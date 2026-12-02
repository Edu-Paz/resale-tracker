import { tw } from '../tailwindClasses.js'
import { useState } from 'react'
import { ApiError, createCategory, deleteCategory, updateCategory } from '../services/api'
import { getToken } from '../services/session'
import { useDialogAccessibility } from '../hooks/useDialogAccessibility'
import ResultBadge from './ResultBadge'

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return '—'
  return `R$ ${Number(value).toFixed(2).replace('.', ',')}`
}

function formatDate(date) {
  if (!date) return 'Sem data'
  return new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR')
}

function formatExpense(expense) {
  return `${expense.name} · ${formatCurrency(expense.amount)}`
}

function itemsForCategory(items, category) {
  const categoryName = category?.name
  return items.filter((item) =>
    item &&
    (String(item.category?.id) === String(category.id) ||
      (categoryName && item.category?.name === categoryName))
  )
}

function CategoryManager({
  categories,
  items = [],
  onCategoryCreated,
  onCategoryUpdated,
  onCategoryDeleted,
  onEditItem,
  onSellItem,
  onDeleteItem,
  onManageExpenses,
}) {
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [categoryToDelete, setCategoryToDelete] = useState(null)
  const [expandedCategoryId, setExpandedCategoryId] = useState(null)
  const editDialogRef = useDialogAccessibility(cancelEditing, isSubmitting, Boolean(editingId))
  const deleteDialogRef = useDialogAccessibility(cancelDelete, Boolean(deletingId), Boolean(categoryToDelete))

  function getError(error, operation = 'create') {
    if (error instanceof ApiError && error.status === 422) {
      if (operation === 'delete') return 'Não é possível excluir uma categoria que possui itens vinculados. Remova ou mova os itens antes de tentar novamente.'
      return operation === 'update' ? 'Já existe uma categoria com esse nome.' : 'Já existe uma categoria com esse nome.'
    }
    return error instanceof ApiError ? error.message : 'Não foi possível concluir a operação. Tente novamente.'
  }

  function startEditing(category) {
    setEditingId(category.id)
    setName(category.name)
    setMessage(null)
  }

  function cancelEditing() {
    if (isSubmitting) return
    setEditingId(null)
    setName('')
    setMessage(null)
  }

  function cancelDelete() {
    if (deletingId) return
    setCategoryToDelete(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    if (!name.trim()) {
      setMessage({ type: 'error', text: 'Informe um nome de categoria com pelo menos um caractere visível.' })
      return
    }
    setIsSubmitting(true)
    setMessage(null)
    try {
      const saved = editingId
        ? await updateCategory(getToken(), editingId, { name: name.trim() })
        : await createCategory(getToken(), { name: name.trim() })
      const successText = editingId ? 'Categoria atualizada.' : 'Categoria criada.'
      if (editingId) onCategoryUpdated(saved)
      else onCategoryCreated(saved)
      cancelEditing()
      setMessage({ type: 'success', text: successText })
    } catch (error) {
      setMessage({ type: 'error', text: getError(error, editingId ? 'update' : 'create') })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function confirmDelete() {
    if (!categoryToDelete || deletingId) return
    const category = categoryToDelete
    setDeletingId(category.id)
    setMessage(null)
    try {
      await deleteCategory(getToken(), category.id)
      onCategoryDeleted(category.id)
      setMessage({ type: 'success', text: 'Categoria excluída.' })
      setCategoryToDelete(null)
    } catch (error) {
      setMessage({ type: 'error', text: getError(error, 'delete') })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className={tw("dashboard-panel category-manager")} aria-labelledby="categories-title">
      <div className={tw("panel-heading")}>
        <div><p className={tw("eyebrow")}>Organização</p><h2 id="categories-title">Gerenciar categorias</h2></div>
        <span className={tw("panel-count")}>{categories.length}</span>
      </div>
      <p className={tw("dashboard-intro category-manager-intro")}>Organize seus itens e mantenha o inventário fácil de encontrar.</p>
      <form className={tw("category-manager-form")} onSubmit={handleSubmit} noValidate>
        <label>
          {editingId ? 'Renomear categoria' : 'Nova categoria'}
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Eletrônicos" required />
        </label>
        <div className={tw("item-footer-actions")}>
          <button className={tw("cta-button")} type="submit" disabled={isSubmitting || !name.trim()}>{isSubmitting ? 'Salvando...' : editingId ? 'Salvar alteração' : 'Criar categoria'}</button>
          {editingId && <button className={tw("secondary-button")} type="button" onClick={cancelEditing} disabled={isSubmitting}>Cancelar</button>}
        </div>
      </form>
      {message && <output className={tw(`form-message form-${message.type}`)} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</output>}
      {categories.length === 0 ? <div className={tw("empty-state-card")}><p className={tw("empty-state-title")}>Nenhuma categoria cadastrada.</p><p className={tw("empty-state-subtitle")}>Crie uma categoria para começar a organizar seus itens.</p></div> : (
        <div className={tw("category-manager-grid")}>
          {categories.map((category) => (
            <article className={tw("category-manager-card")} key={category.id}>
              <span className={tw("category-manager-icon")} aria-hidden="true">{category.name.charAt(0).toUpperCase()}</span>
              <strong>{category.name}</strong>
              <span className={tw("category-manager-count")}>
                {(() => { const n = itemsForCategory(items, category).length; return n === 1 ? '1 item' : `${n} itens` })()}
              </span>
              <div className={tw("item-footer-actions")}>
                <button className={tw("secondary-button category-manager-view-btn")} type="button" onClick={() => setExpandedCategoryId((current) => (current === category.id ? null : category.id))}>{expandedCategoryId === category.id ? 'Ocultar itens' : 'Ver itens'}</button>
                <button className={tw("secondary-button")} type="button" onClick={() => startEditing(category)}>Editar</button>
                <button className={tw("destructive-button")} type="button" onClick={() => setCategoryToDelete(category)} disabled={Boolean(deletingId)}>{deletingId === category.id ? 'Excluindo...' : 'Excluir'}</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {editingId && (
        <div ref={editDialogRef} className={tw("modal-backdrop")} role="dialog" aria-modal="true" aria-labelledby="edit-category-title" tabIndex="-1" onClick={() => !isSubmitting && cancelEditing()}>
          <section className={tw("dashboard-panel form-panel modal-form-panel category-edit-modal")} onClick={(event) => event.stopPropagation()}>
            <div className={tw("panel-heading")}>
              <div>
                <p className={tw("eyebrow")}>Organização</p>
                <h2 id="edit-category-title">Editar categoria</h2>
              </div>
              <button className={tw("inline-action")} type="button" onClick={cancelEditing} disabled={isSubmitting}>Fechar</button>
            </div>
            <form className={tw("dashboard-form")} onSubmit={handleSubmit} noValidate>
              <label>
                Nome da categoria
                <input value={name} onChange={(event) => setName(event.target.value)} autoFocus required />
              </label>
              {message && <output className={tw(`form-message form-${message.type}`)} role="alert">{message.text}</output>}
              <div className={tw("modal-actions")}>
                <button className={tw("secondary-button")} type="button" onClick={cancelEditing} disabled={isSubmitting}>Cancelar</button>
                <button className={tw("cta-button")} type="submit" disabled={isSubmitting || !name.trim()}>{isSubmitting ? 'Salvando...' : 'Salvar alteração'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {categoryToDelete && (
        <div ref={deleteDialogRef} className={tw("modal-backdrop")} role="dialog" aria-modal="true" aria-labelledby="delete-category-title" tabIndex="-1" onClick={cancelDelete}>
          <div className={tw("modal-dialog")} onClick={(event) => event.stopPropagation()}>
            <p className={tw("eyebrow")}>Confirmação de exclusão</p>
            <h3 id="delete-category-title">Excluir «{categoryToDelete.name}»?</h3>
            <p>
              Esta ação é permanente. A categoria só pode ser excluída se não houver itens vinculados a ela.
              Os itens vinculados não são excluídos automaticamente.
            </p>
            {message?.type === 'error' && <output className={tw("form-message form-error")} role="alert">{message.text}</output>}
            <div className={tw("modal-actions")}>
              <button className={tw("secondary-button")} type="button" onClick={cancelDelete} disabled={Boolean(deletingId)}>Cancelar</button>
              <button className={tw("destructive-button destructive-button--fill")} type="button" onClick={confirmDelete} disabled={Boolean(deletingId)}>
                {deletingId ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
{expandedCategoryId && (() => {
        const expandedCategory = categories.find((cat) => String(cat.id) === String(expandedCategoryId))
        if (!expandedCategory) return null
        const catItems = itemsForCategory(items, expandedCategory)
        return (
          <section className={tw("category-items-section")} aria-labelledby={`category-items-title-${expandedCategory.id}`}>
            <div className={tw("panel-heading")}>
              <div>
                <p className={tw("eyebrow")}>Itens da categoria</p>
                <h2 id={`category-items-title-${expandedCategory.id}`}>{expandedCategory.name}</h2>
              </div>
              <div className={tw("panel-heading-actions")}>
                <span className={tw("panel-count")}>{catItems.length} {catItems.length === 1 ? 'item' : 'itens'}</span>
                <button className={tw("inline-action")} type="button" onClick={() => setExpandedCategoryId(null)}>Fechar</button>
              </div>
            </div>
            {catItems.length === 0 ? (
              <div className={tw("empty-state-card")}>
                <p className={tw("empty-state-title")}>Nenhum item nesta categoria.</p>
                <p className={tw("empty-state-subtitle")}>Os itens cadastrados nesta categoria aparecerão aqui.</p>
              </div>
            ) : (
              <div className={tw("item-card-grid category-items-grid")}>
                {catItems.map((item) => (
                  <article className={tw("item-card")} key={item.id}>
                    {item.imgUrl && (
                      <div className={tw("item-card-media")}>
                        <img src={item.imgUrl} alt={item.name} className={tw("item-card-image")} loading="lazy"
                          onError={(e) => { e.currentTarget.parentElement.style.display = 'none' }} />
                      </div>
                    )}
                    <div className={tw("item-card-header")}>
                      <div className={tw("item-card-title-group")}>
                        <div className={tw("item-badges-row")}>
                          <span className={tw("category-badge")}>{item.category?.name || 'Sem categoria'}</span>
                          {item.status === 'AVAILABLE' && <span className={tw("stock-tag")}>Em estoque</span>}
                        </div>
                        <h3 className={tw("item-name")}>{item.name}</h3>
                      </div>
                      {item.status === 'SOLD' && (
                        <div className={tw("item-stamp-wrapper")}><ResultBadge profit={item.profit} margin={item.margin} /></div>
                      )}
                    </div>
                    <dl className={tw("item-card-details")}>
                      <div className={tw("detail-item")}><dt>Preço de compra</dt><dd>{formatCurrency(item.buyPrice)}</dd></div>
                      <div className={tw("detail-item")}><dt>Data de compra</dt><dd>{formatDate(item.buyDate)}</dd></div>
                      {item.status === 'SOLD' && (
                        <>
                          <div className={tw("detail-item")}><dt>Preço de venda</dt><dd>{formatCurrency(item.sellPrice)}</dd></div>
                          <div className={tw("detail-item")}><dt>Data da venda</dt><dd>{formatDate(item.sellDate)}</dd></div>
                        </>
                      )}
                    </dl>
                    {item.expenses?.length > 0 && (
                      <div className={tw("item-card-expenses")}>
                        <div className={tw("item-card-expenses-heading")}><span>Últimos gastos adicionais</span></div>
                        <ul>
                          {item.expenses.slice(-3).reverse().map((expense) => <li key={expense.id}>{formatExpense(expense)}</li>)}
                        </ul>
                      </div>
                    )}
                    <div className={tw("item-card-footer")}>
                      <div className={tw("item-footer-actions")}>
                        {item.status === 'AVAILABLE' && onSellItem && (
                          <button className={tw("cta-button item-sell-btn")} type="button" onClick={() => onSellItem(item)}>Registrar venda</button>
                        )}
                        {onEditItem && (
                          <button className={tw("secondary-button")} type="button" onClick={() => onEditItem(item)}>Editar</button>
                        )}
                        {onDeleteItem && (
                          <button className={tw("destructive-button")} type="button" onClick={() => onDeleteItem(item)}>Excluir</button>
                        )}
                        {onManageExpenses && (
                          <button className={tw("secondary-button item-expenses-button")} type="button" onClick={() => onManageExpenses(item)}>Gastos</button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )
      })()}
    </section>
  )
}

export default CategoryManager
