import { tw } from '../tailwindClasses.js'
import { useEffect, useState } from 'react'
import { ApiError, createExpense, deleteExpense, getExpensesByItem, getItemById, updateExpense } from '../services/api'
import { getToken } from '../services/session'
import { useDialogAccessibility } from '../hooks/useDialogAccessibility'
import { validatePositiveValue, validateVisibleText } from '../utils/formValidation'

function formatCurrency(value) {
  return `R$ ${Number(value || 0).toFixed(2).replace('.', ',')}`
}

function errorMessage(error) {
  return error instanceof ApiError ? error.message : 'Não foi possível concluir a operação. Tente novamente.'
}

function ExpenseManager({ item, onClose, onExpensesChanged }) {
  const [expenses, setExpenses] = useState([])
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingExpenseId, setDeletingExpenseId] = useState(null)
  const [idempotencyKey, setIdempotencyKey] = useState(null)
  const isBusy = isSubmitting || deletingExpenseId !== null
  const dialogRef = useDialogAccessibility(onClose, isBusy)

  useEffect(() => {
    let active = true
    getExpensesByItem(getToken(), item.id)
      .then((data) => {
        if (active) {
          setExpenses(data)
          onExpensesChanged?.(null, data)
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(true)
          setMessage({ type: 'error', text: errorMessage(error) })
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [item.id, onExpensesChanged, reloadKey])

  function resetForm() {
    setName('')
    setAmount('')
    setEditingId(null)
    setIdempotencyKey(null)
  }

  function editExpense(expense) {
    setEditingId(expense.id)
    setName(expense.name)
    setAmount(String(expense.amount))
    setIdempotencyKey(null)
    setMessage(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    const nameError = validateVisibleText(name, 'uma descrição para o gasto')
    if (nameError) {
      setMessage({ type: 'error', text: nameError })
      return
    }
    const amountError = validatePositiveValue(amount, 'valor do gasto')
    if (amountError) {
      setMessage({ type: 'error', text: amountError })
      return
    }
    const trimmedName = name.trim()
    const parsedAmount = Number(amount)

    setIsSubmitting(true)
    setMessage(null)
    try {
      const token = getToken()
      const requestKey = idempotencyKey || window.crypto.randomUUID()
      if (!idempotencyKey) setIdempotencyKey(requestKey)
      const saved = editingId
        ? await updateExpense(token, editingId, { name: trimmedName, amount: parsedAmount })
        : await createExpense(
            token,
            { name: trimmedName, amount: parsedAmount, itemId: item.id },
            requestKey,
          )
      setExpenses((current) => {
        const nextExpenses = editingId
          ? current.map((expense) => expense.id === saved.id ? saved : expense)
          : [...current, saved]
        getItemById(token, item.id)
          .then((updatedItem) => onExpensesChanged?.(updatedItem, nextExpenses))
          .catch((error) => setMessage({ type: 'error', text: errorMessage(error) }))
        return nextExpenses
      })
      resetForm()
      setMessage({ type: 'success', text: editingId ? 'Gasto atualizado.' : 'Gasto adicionado ao item.' })
    } catch (error) {
      setMessage({ type: 'error', text: errorMessage(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete(expense) {
    if (deletingExpenseId !== null) return
    if (!window.confirm(`Excluir o gasto "${expense.name}"?`)) return
    setDeletingExpenseId(expense.id)
    try {
      await deleteExpense(getToken(), expense.id)
      setExpenses((current) => {
        const nextExpenses = current.filter((currentExpense) => currentExpense.id !== expense.id)
        getItemById(getToken(), item.id)
          .then((updatedItem) => onExpensesChanged?.(updatedItem, nextExpenses))
          .catch((error) => setMessage({ type: 'error', text: errorMessage(error) }))
        return nextExpenses
      })
      if (editingId === expense.id) resetForm()
    } catch (error) {
      setMessage({ type: 'error', text: errorMessage(error) })
    } finally {
      setDeletingExpenseId(null)
    }
  }

  return (
    <div ref={dialogRef} className={tw("modal-backdrop")} role="dialog" aria-modal="true" aria-labelledby="expense-manager-title" tabIndex="-1" aria-busy={isBusy} onClick={() => !isBusy && onClose()}>
      <section className={tw("dashboard-panel form-panel modal-form-panel expense-dialog")} onClick={(event) => event.stopPropagation()}>
        <div className={tw("panel-heading")}>
          <div>
            <p className={tw("eyebrow")}>Custos do item</p>
            <h2 id="expense-manager-title">Gastos de «{item.name}»</h2>
          </div>
          <button className={tw("inline-action")} type="button" onClick={onClose} disabled={isBusy}>Fechar</button>
        </div>
        <form className={tw("dashboard-form expense-form")} onSubmit={handleSubmit} noValidate>
          <div className={tw("form-grid")}>
            <label>Descrição<input value={name} onChange={(event) => { setName(event.target.value); setIdempotencyKey(null) }} placeholder="Ex.: Frete" required /></label>
            <label>Valor<input value={amount} onChange={(event) => { setAmount(event.target.value); setIdempotencyKey(null) }} type="number" min="0.01" step="0.01" placeholder="0,00" required /></label>
          </div>
          {message && <output className={tw(`form-message form-${message.type}`)} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</output>}
          <div className={tw("modal-actions")}>
            {editingId && <button className={tw("secondary-button")} type="button" onClick={resetForm} disabled={isBusy}>Cancelar edição</button>}
            <button className={tw("cta-button")} type="submit" disabled={isBusy}>{isSubmitting ? 'Salvando...' : editingId ? 'Salvar gasto' : 'Adicionar gasto'}</button>
          </div>
        </form>
        {isLoading ? <p className={tw("user-loading")} role="status" aria-live="polite">Carregando gastos...</p> : loadError ? (
          <div className={tw("empty-state-card")}>
            <p className={tw("empty-state-title")}>Não foi possível carregar os gastos.</p>
            <button className={tw("secondary-button")} type="button" onClick={() => {
              setIsLoading(true)
              setLoadError(false)
              setMessage(null)
              setReloadKey((key) => key + 1)
            }}>
              Tentar novamente
            </button>
          </div>
        ) : expenses.length === 0 ? (
          <p className={tw("empty-state")}>Nenhum gasto vinculado a este item.</p>
        ) : (
          <ul className={tw("expense-list")}>
            {expenses.map((expense) => (
              <li className={tw("expense-row")} key={expense.id}>
                <div><strong>{expense.name}</strong><span>{formatCurrency(expense.amount)}</span></div>
                <div className={tw("item-actions-buttons")}>
                  <button className={tw("secondary-button")} type="button" onClick={() => editExpense(expense)} disabled={isBusy}>Editar</button>
                  <button className={tw("destructive-button")} type="button" onClick={() => handleDelete(expense)} disabled={isBusy}>
                    {deletingExpenseId === expense.id ? 'Excluindo...' : 'Excluir'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default ExpenseManager
