import { tw } from '../tailwindClasses.js'
import {useCallback, useEffect, useState} from 'react'
import {ApiError, deleteItem, getCategories, getCurrentUser, getExpensesByItem, getFinancialSummary, getItems, sellItem, updateItem} from '../services/api'
import {getToken} from '../services/session'
import {useDialogAccessibility} from '../hooks/useDialogAccessibility'
import {routes} from '../routes/appRoutes'
import {getTodayLocalDate, parseDateInput, validateDateNotFuture, validateDateOrder, validatePositiveValue, validateUrl, validateVisibleText} from '../utils/formValidation'
import CategoryForm from '../components/CategoryForm'
import ItemForm from '../components/ItemForm'
import ItemList from '../components/ItemList'
import ResultBadge from '../components/ResultBadge'
import ExpenseManager from '../components/ExpenseManager'
import CategoryManager from '../components/CategoryManager'
import AccountSettings from '../components/AccountSettings'

function getFormErrorMessage(error) {
    if (error instanceof ApiError) {
        if (/sell date.*before.*buy date/i.test(error.message) || (/sell date/i.test(error.message) && /buy date/i.test(error.message))) {
            return 'A data de venda não pode ser anterior à data de compra.'
        }
        if (/buy date.*future/i.test(error.message)) {
            return 'A data de compra não pode ser futura.'
        }
        if (/sell date.*future/i.test(error.message)) {
            return 'A data de venda não pode ser futura.'
        }
        return error.message
    }
    return 'Não foi possível concluir a operação. Tente novamente.'
}

function formatCurrency(value) {
    return `R$ ${Number(value).toFixed(2).replace('.', ',')}`
}

function formatPercentage(value) {
    return `${Number(value || 0).toFixed(2).replace('.', ',')}%`
}

function formatDate(date) {
    return date ? new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR') : 'Sem data'
}

function validateItemFormInput({ name, buyPrice, buyDate, categoryId, status, sellPrice, sellDate }) {
    const nameError = validateVisibleText(name, 'um nome para o item')
    if (nameError) return { error: nameError }
    const buyPriceError = validatePositiveValue(buyPrice, 'preço de compra')
    if (buyPriceError) return { error: buyPriceError }
    const buyDateError = validateDateNotFuture(buyDate, 'compra')
    if (buyDateError) return { error: buyDateError }
    const parsedBuyDate = parseDateInput(buyDate)
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return { error: 'Selecione uma categoria.' }
    }

    let parsedSellDate = null
    let parsedSellPrice = null

    if (status === 'SOLD') {
        const sellPriceError = validatePositiveValue(sellPrice, 'preço de venda')
        if (sellPriceError) return { error: sellPriceError }
        parsedSellPrice = Number(sellPrice)

        const sellDateError = validateDateNotFuture(sellDate, 'venda')
        if (sellDateError) return { error: sellDateError }
        parsedSellDate = parseDateInput(sellDate)
        const dateOrderError = validateDateOrder(parsedBuyDate, parsedSellDate, 'compra', 'venda')
        if (dateOrderError) return { error: dateOrderError }
    }

    return {
        data: {
            name: name.trim(),
            buyPrice,
            buyDate: parsedBuyDate,
            categoryId,
            status,
            sellPrice: status === 'SOLD' ? parsedSellPrice : null,
            sellDate: status === 'SOLD' ? parsedSellDate : null,
        }
    }
}

function SellItemPanel({
    sellingItem,
    sellPrice,
    sellDate,
    isSelling,
    sellMessage,
    onClose,
    onSubmit,
    onPriceChange,
    onDateChange,
}) {
    const today = getTodayLocalDate()
    const dialogRef = useDialogAccessibility(onClose, isSelling)

    return (
        <div ref={dialogRef} className={tw("modal-backdrop")} role="dialog" aria-modal="true" aria-labelledby="sell-item-title" tabIndex="-1" onClick={() => !isSelling && onClose()}>
            <section className={tw("dashboard-panel form-panel modal-form-panel")} onClick={(event) => event.stopPropagation()}>
            <div className={tw("panel-heading")}>
                <div>
                    <p className={tw("eyebrow")}>Registrar venda</p>
                    <h2 id="sell-item-title">Vender «{sellingItem.name}»</h2>
                </div>
                <button className={tw("inline-action")} type="button" onClick={onClose} disabled={isSelling}>Cancelar</button>
            </div>
            <form className={tw("dashboard-form")} onSubmit={onSubmit} noValidate>
                <label>
                    <span>Preço de compra</span>
                    <strong className={tw("sell-readonly")}>{formatCurrency(sellingItem.buyPrice)}</strong>
                </label>
                <div className={tw("form-grid")}>
                    <label>
                        <span>Preço de venda</span>
                        <input
                            name="sellPrice"
                            type="number"
                            min="0.01"
                            step="0.01"
                            placeholder="0,00"
                            value={sellPrice}
                            onChange={onPriceChange}
                            required
                        />
                    </label>
                    <label>
                        <span>Data da venda</span>
                        <input
                            name="sellDate"
                            type="date"
                            lang="pt-BR"
                            min={sellingItem.buyDate || undefined}
                            max={today}
                            value={sellDate}
                            onChange={onDateChange}
                            required
                        />
                    </label>
                </div>
                {sellMessage && (
                    <output
                        className={tw(`form-message form-${sellMessage.type}`)}
                        role={sellMessage.type === 'error' ? 'alert' : undefined}
                    >
                        {sellMessage.text}
                    </output>
                )}
                <button
                    className={tw("cta-button")}
                    type="submit"
                    disabled={isSelling || !sellPrice || !sellDate}
                >
                    {isSelling ? 'Registrando...' : 'Registrar venda'}
                </button>
            </form>
            </section>
        </div>
    )
}

function EditItemPanel({
    editingItem,
    categories,
    editItemCategory,
    editBuyDate,
    editStatus,
    editSellPrice,
    editSellDate,
    isEditing,
    editMessage,
    onClose,
    onSubmit,
    onCategoryChange,
    onBuyDateChange,
    onStatusChange,
    onSellPriceChange,
    onSellDateChange,
}) {
    const today = getTodayLocalDate()
    const dialogRef = useDialogAccessibility(onClose, isEditing)

    return (
        <div ref={dialogRef} className={tw("modal-backdrop")} role="dialog" aria-modal="true" aria-labelledby="edit-item-title" tabIndex="-1" onClick={() => !isEditing && onClose()}>
            <section className={tw("dashboard-panel form-panel modal-form-panel")} aria-labelledby="edit-item-title" onClick={(event) => event.stopPropagation()}>
            <div className={tw("panel-heading")}>
                <div>
                    <p className={tw("eyebrow")}>Atualizar estoque</p>
                    <h2 id="edit-item-title">Editar «{editingItem.name}»</h2>
                </div>
                <button className={tw("inline-action")} type="button" onClick={onClose} disabled={isEditing}>Cancelar</button>
            </div>
            <form className={tw("dashboard-form")} onSubmit={onSubmit} noValidate>
                <label>
                    <span>Nome do item</span>
                    <input name="name" defaultValue={editingItem.name} required />
                </label>
                <div className={tw("form-grid")}>
                    <label>
                        <span>Preço de compra</span>
                        <input
                            name="buyPrice"
                            type="number"
                            min="0.01"
                            step="0.01"
                            defaultValue={editingItem.buyPrice}
                            required
                        />
                    </label>
                    <label>
                        <span>Data da compra</span>
                        <input
                            name="buyDate"
                            type="date"
                            lang="pt-BR"
                            max={today}
                            value={editBuyDate}
                            onChange={onBuyDateChange}
                            required
                        />
                    </label>
                </div>
                <label>
                    <span>Imagem <span className={tw("optional-label")}>(opcional)</span></span>
                    <input
                        name="imgUrl"
                        type="url"
                        defaultValue={editingItem.imgUrl || ''}
                        placeholder="https://..."
                    />
                </label>
                <label>
                    <span>Categoria</span>
                    <select
                        name="categoryId"
                        value={editItemCategory}
                        onChange={onCategoryChange}
                        required
                    >
                        <option value="" disabled>Selecione uma categoria</option>
                        {categories.map((category) => (
                            <option value={category.id} key={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    <span>Status do item</span>
                    <select
                        name="status"
                        value={editStatus}
                        onChange={onStatusChange}
                        required
                    >
                        <option value="AVAILABLE">Em estoque</option>
                        <option value="SOLD">Vendido</option>
                    </select>
                </label>
                {editStatus === 'AVAILABLE' && editingItem.status === 'SOLD' && (
                    <p className={tw("form-hint")}>
                        Ao reverter o status para «Em estoque», os dados da venda (preço, data, lucro e margem) serão removidos e o saldo atualizado.
                    </p>
                )}
                {editStatus === 'SOLD' && (
                    <div className={tw("form-grid")}>
                        <label>
                            <span>Preço de venda</span>
                            <input
                                name="sellPrice"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="0,00"
                                value={editSellPrice}
                                onChange={onSellPriceChange}
                                required
                            />
                        </label>
                        <label>
                            <span>Data da venda</span>
                            <input
                                name="sellDate"
                                type="date"
                                lang="pt-BR"
                                min={editBuyDate || undefined}
                                max={today}
                                value={editSellDate}
                                onChange={onSellDateChange}
                                required
                            />
                        </label>
                    </div>
                )}
                {editMessage && (
                    <output
                        className={tw(`form-message form-${editMessage.type}`)}
                        role={editMessage.type === 'error' ? 'alert' : undefined}
                    >
                        {editMessage.text}
                    </output>
                )}
                <button className={tw("cta-button")} type="submit" disabled={isEditing}>
                    {isEditing ? 'Salvando...' : 'Salvar alterações'}
                </button>
            </form>
            </section>
        </div>
    )
}

function DeleteItemDialog({ item, error, isDeleting, onCancel, onConfirm }) {
    const dialogRef = useDialogAccessibility(onCancel, isDeleting, Boolean(item))

    if (!item) return null

    return (
        <div ref={dialogRef} className={tw("modal-backdrop")} role="dialog" aria-modal="true" aria-labelledby="delete-dialog-title" tabIndex="-1" onClick={() => !isDeleting && onCancel()}>
            <div className={tw("modal-dialog")} onClick={(event) => event.stopPropagation()}>
                <p className={tw("eyebrow")}>Confirmação</p>
                <h3 id="delete-dialog-title">Excluir «{item.name}»?</h3>
                <p>
                    Esta ação removerá a ficha do item permanentemente do seu estoque.
                    {item.status === 'SOLD' ? ' Como este item foi registrado como vendido, o saldo acumulado será recalculado.' : ''}
                </p>
                {error && <output className={tw("form-message form-error")} role="alert">{error}</output>}
                <div className={tw("modal-actions")}>
                    <button
                        className={tw("secondary-button")}
                        type="button"
                        onClick={onCancel}
                        disabled={isDeleting}
                    >
                        Cancelar
                    </button>
                    <button
                        className={tw("destructive-button destructive-button--fill")}
                        type="button"
                        onClick={onConfirm}
                        disabled={isDeleting}
                    >
                        {isDeleting ? 'Excluindo...' : 'Confirmar exclusão'}
                    </button>
                </div>
            </div>
        </div>
    )
}

function OverviewTab({
    user,
    financialSummary,
    categories,
    availableItems,
    soldItems,
    onEditItem,
    onSellItem,
}) {
    const soldCount = financialSummary?.soldItems ?? soldItems.length
    const availableCount = financialSummary?.availableItems ?? availableItems.length
    const soldCountLabel = soldCount === 1 ? 'venda concluída' : 'vendas concluídas'
    const categoriesCountLabel = categories.length === 1 ? 'categoria criada' : 'categorias criadas'

    return (
        <>
            <section className={tw("metric-grid")} aria-label="Resumo financeiro">
                <article className={tw(
                    'metric-card',
                    Number(user.balance) < 0 ? 'metric-card-negative' : 'metric-card-highlight',
                )}>
                    <span className={tw("user-label")}>Saldo acumulado</span>
                    <strong>{formatCurrency(user.balance)}</strong>
                    <span className={tw("metric-detail")}>Resultado atual</span>
                </article>
                <article className={tw("metric-card")}>
                    <span className={tw("user-label")}>Lucro realizado</span>
                    <strong className={tw("metric-profit")}>{formatCurrency(financialSummary?.totalProfit ?? 0)}</strong>
                    <span className={tw("metric-detail")}>{soldCount} {soldCountLabel}</span>
                </article>
                <article className={tw("metric-card")}>
                    <span className={tw("user-label")}>Prejuízo acumulado</span>
                    <strong className={tw("metric-loss")}>{formatCurrency(financialSummary?.totalLoss ?? 0)}</strong>
                    <span className={tw("metric-detail")}>Vendas abaixo do custo</span>
                </article>
                <article className={tw("metric-card")}>
                    <span className={tw("user-label")}>Margem média</span>
                    <strong>{formatPercentage(financialSummary?.averageMargin)}</strong>
                    <span className={tw("metric-detail")}>{availableCount} itens aguardando venda</span>
                </article>
            </section>

            <div className={tw("dashboard-columns")}>
                <section className={tw("dashboard-panel")} aria-labelledby="available-title">
                    <div className={tw("panel-heading")}>
                        <div>
                            <p className={tw("eyebrow")}>Estoque ativo</p>
                            <h2 id="available-title">Itens à venda</h2>
                        </div>
                        <span className={tw("panel-count")}>{availableItems.length}</span>
                    </div>
                    {availableItems.length === 0 ? (
                        <p className={tw("empty-state")}>Nenhum item disponível para venda.</p>
                    ) : (
                        <ul className={tw("item-list")}>
                            {availableItems.slice(0, 5).map((item) => (
                                <li className={tw("item-row available")} key={item.id}>
                                    <div>
                                        <strong>{item.name}</strong>
                                        <span>{item.category?.name || 'Sem categoria'}</span>
                                    </div>
                                    <div className={tw("item-actions")}>
                                        <strong>{formatCurrency(item.buyPrice)}</strong>
                                        <span className={tw("stock-tag")}>Em estoque</span>
                                        <div className={tw("item-actions-buttons")}>
                                            <button
                                                className={tw("secondary-button")}
                                                type="button"
                                                onClick={() => onEditItem(item)}
                                                aria-label={`Editar ${item.name}`}
                                            >
                                                Editar
                                            </button>
                                            <button
                                                className={tw("secondary-button")}
                                                type="button"
                                                onClick={() => onSellItem(item)}
                                                aria-label={`Vender ${item.name}`}
                                            >
                                                Vender
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className={tw("dashboard-panel")} aria-labelledby="activity-title">
                    <div className={tw("panel-heading")}>
                        <div>
                            <p className={tw("eyebrow")}>Histórico</p>
                            <h2 id="activity-title">Últimas vendas</h2>
                        </div>
                        <span className={tw("panel-count")}>{soldCount}</span>
                    </div>
                    {soldItems.length === 0 ? (
                        <p className={tw("empty-state")}>Suas vendas concluídas aparecerão aqui.</p>
                    ) : (
                        <div className={tw("item-list")}>
                            {soldItems.slice(-5).reverse().map((item) => (
                                <article className={tw("item-row sold")} key={item.id}>
                                    <div>
                                        <strong>{item.name}</strong>
                                        <span>Compra: {formatCurrency(item.buyPrice)} · Venda: {formatCurrency(item.sellPrice)}</span>
                                        <span>{formatDate(item.sellDate)}</span>
                                    </div>
                                    <div className={tw("item-actions-buttons")}>
                                        <ResultBadge profit={item.profit} margin={item.margin} />
                                        <button
                                            className={tw("secondary-button")}
                                            type="button"
                                            onClick={() => onEditItem(item)}
                                            aria-label={`Editar ${item.name}`}
                                        >
                                            Editar
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <section className={tw("dashboard-footer")} aria-label="Resumo da conta">
                <span><strong>{categories.length}</strong> {categoriesCountLabel}</span>
                <span><strong>{formatCurrency(financialSummary?.totalExpenses ?? 0)}</strong> em gastos adicionais</span>
            </section>
        </>
    )
}

function UserPage({onNavigate, onLogout, onAccountDeleted, initialTab = 'overview'}) {
    const [user, setUser] = useState(null)
    const [items, setItems] = useState([])
    const [categories, setCategories] = useState([])
    const [financialSummary, setFinancialSummary] = useState(null)
    const [errorMessage, setErrorMessage] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [reloadKey, setReloadKey] = useState(0)
    const activeTab = initialTab
    const [sellingItem, setSellingItem] = useState(null)
    const [sellPrice, setSellPrice] = useState('')
    const [sellDate, setSellDate] = useState('')
    const [isSelling, setIsSelling] = useState(false)
    const [sellMessage, setSellMessage] = useState(null)
    const [editingItem, setEditingItem] = useState(null)
    const [editItemCategory, setEditItemCategory] = useState('')
    const [editBuyDate, setEditBuyDate] = useState('')
    const [editStatus, setEditStatus] = useState('AVAILABLE')
    const [editSellPrice, setEditSellPrice] = useState('')
    const [editSellDate, setEditSellDate] = useState('')
    const [isEditing, setIsEditing] = useState(false)
    const [editMessage, setEditMessage] = useState(null)
    const [deletingItem, setDeletingItem] = useState(null)
    const [isDeleting, setIsDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState(null)
    const [expensesItem, setExpensesItem] = useState(null)

    function navigateToTab(tab) {
        const tabRoutes = {
            overview: routes.user,
            items: routes.items,
            item: routes.newItem,
            categories: routes.categories,
            category: routes.categories,
        }
        onNavigate(tabRoutes[tab] || routes.user)
    }

    useEffect(() => {
        let active = true
        const token = getToken()
        if (!token) {
            onNavigate(routes.login)
            return () => { active = false }
        }

        async function loadDashboard() {
            const [currentUser, summary, userItems, userCategories] = await Promise.all([
                getCurrentUser(token),
                getFinancialSummary(token),
                getItems(token),
                getCategories(token),
            ])
            const expenseData = await Promise.all(userItems.map(async (item) => {
                const expenses = await getExpensesByItem(token, item.id)
                return [item.id, expenses]
            }))

            if (!active) return

            const expensesByItem = new Map(expenseData)
            setUser(currentUser)
            setFinancialSummary(summary)
            setItems(userItems.map((item) => ({
                ...item,
                expenses: expensesByItem.get(item.id) || [],
            })))
            setCategories(userCategories)
        }

        loadDashboard()
            .catch((error) => {
                if (!active || (error instanceof ApiError && error.status === 401)) return
                setErrorMessage(error instanceof ApiError && error.status === 403
                    ? 'Você não tem acesso a esses dados. Confira sua conta e tente novamente.'
                    : 'Não foi possível carregar seus dados. Verifique sua conexão e tente novamente.')
            })
            .finally(() => {
                if (active) setIsLoading(false)
            })

        return () => { active = false }
    }, [onNavigate, reloadKey])

    function handleLogout() {
        onLogout()
    }

    function handleDeleteItem(item) {
        setDeletingItem(item)
        setDeleteError(null)
    }

    async function confirmDeleteItem() {
        if (!deletingItem || isDeleting) return

        const token = getToken()
        setIsDeleting(true)
        setDeleteError(null)

        try {
            await deleteItem(token, deletingItem.id)
            setItems((currentItems) => currentItems.filter((item) => item.id !== deletingItem.id))
            const [currentUser, summary] = await Promise.all([getCurrentUser(token), getFinancialSummary(token)])
            setUser(currentUser)
            setFinancialSummary(summary)
            setDeletingItem(null)
        } catch (error) {
            setDeleteError(getFormErrorMessage(error))
        } finally {
            setIsDeleting(false)
        }
    }

    function openSellModal(item) {
        setSellingItem(item)
        setSellPrice('')
        setSellDate('')
    }

    function openExpenses(item) {
        setExpensesItem(item)
    }

    const handleExpensesChanged = useCallback((updatedItem, expenses) => {
        if (!expensesItem) return
        setItems((currentItems) => currentItems.map((item) => (
            item.id === expensesItem.id
                ? updatedItem ? { ...updatedItem, expenses } : { ...item, expenses }
                : item
        )))
        getFinancialSummary(getToken())
            .then(setFinancialSummary)
            .catch(() => setErrorMessage('Não foi possível atualizar o resumo financeiro.'))
    }, [expensesItem])

    function handleCategoryUpdated(updatedCategory) {
        setCategories((current) => current.map((category) => category.id === updatedCategory.id ? updatedCategory : category))
        setItems((current) => current.map((item) => item.category?.id === updatedCategory.id
            ? { ...item, category: { ...item.category, name: updatedCategory.name } }
            : item))
    }

    function closeSellModal() {
        setSellingItem(null)
        setSellPrice('')
        setSellDate('')
        setSellMessage(null)
    }

    function openEditItem(item) {
        setEditingItem(item)
        setEditItemCategory(item.category?.id ? String(item.category.id) : '')
        setEditBuyDate(item.buyDate || '')
        setEditStatus(item.status || 'AVAILABLE')
        setEditSellPrice(item.sellPrice != null ? String(item.sellPrice) : '')
        setEditSellDate(item.sellDate || '')
        setEditMessage(null)
        navigateToTab('items')
    }

    function closeEditItem() {
        setEditingItem(null)
        setEditItemCategory('')
        setEditBuyDate('')
        setEditStatus('AVAILABLE')
        setEditSellPrice('')
        setEditSellDate('')
        setEditMessage(null)
    }

    async function handleEditItemSubmit(event) {
        event.preventDefault()
        if (isEditing || !editingItem) return

        const form = event.currentTarget
        const formData = new FormData(form)
        const validation = validateItemFormInput({
            name: formData.get('name'),
            buyPrice: Number(formData.get('buyPrice')),
            buyDate: editBuyDate,
            categoryId: Number(formData.get('categoryId')),
            status: editStatus,
            sellPrice: editSellPrice,
            sellDate: editSellDate,
        })

        if (validation.error) {
            setEditMessage({ type: 'error', text: validation.error })
            return
        }

        const item = validation.data
        const imgUrl = formData.get('imgUrl')?.trim()
        const imgUrlError = validateUrl(imgUrl, 'a imagem')
        if (imgUrlError) {
            setEditMessage({ type: 'error', text: imgUrlError })
            return
        }
        if (imgUrl) item.imgUrl = imgUrl

        setIsEditing(true)
        setEditMessage(null)
        try {
            const token = getToken()
            const updatedItem = await updateItem(token, editingItem.id, item)
            setItems((currentItems) => currentItems.map((currentItem) => (
                currentItem.id === updatedItem.id
                    ? {
                        ...updatedItem,
                        expenses: currentItem.expenses || [],
                    }
                    : currentItem
            )))
            const [currentUser, summary] = await Promise.all([getCurrentUser(token), getFinancialSummary(token)])
            setUser(currentUser)
            setFinancialSummary(summary)
            closeEditItem()
        } catch (error) {
            setEditMessage({type: 'error', text: getFormErrorMessage(error)})
        } finally {
            setIsEditing(false)
        }
    }

    async function handleSellSubmit(event) {
        event.preventDefault()
        if (isSelling || !sellingItem) return

        const token = getToken()
        const sellDateError = validateDateNotFuture(sellDate, 'venda')
        if (sellDateError) {
            setSellMessage({ type: 'error', text: sellDateError })
            return
        }
        const parsedSellDate = parseDateInput(sellDate)
        const dateOrderError = validateDateOrder(sellingItem.buyDate, parsedSellDate, 'compra', 'venda')
        if (dateOrderError) {
            setSellMessage({ type: 'error', text: dateOrderError })
            return
        }

        const priceError = validatePositiveValue(sellPrice, 'preço de venda')
        if (priceError) {
            setSellMessage({type: 'error', text: priceError})
            return
        }
        const price = Number(sellPrice)

        setIsSelling(true)
        setSellMessage(null)

        try {
            const updatedItem = await sellItem(token, sellingItem.id, {
                sellPrice: price,
                sellDate: parsedSellDate,
            })
            setItems((currentItems) => currentItems.map((item) => (
                item.id === updatedItem.id
                    ? {
                        ...updatedItem,
                        expenses: item.expenses || [],
                    }
                    : item
            )))
            const [currentUser, summary] = await Promise.all([getCurrentUser(token), getFinancialSummary(token)])
            setUser(currentUser)
            setFinancialSummary(summary)
            closeSellModal()
        } catch (error) {
            setSellMessage({type: 'error', text: getFormErrorMessage(error)})
        } finally {
            setIsSelling(false)
        }
    }

    if (errorMessage) {
        return (
            <main className={tw("user-main")} tabIndex="-1">
                <section className={tw("dashboard-panel")} aria-labelledby="dashboard-error-title">
                    <h1 id="dashboard-error-title">Não foi possível carregar o painel</h1>
                    <p className={tw("form-message form-error")} role="alert">{errorMessage}</p>
                    <button className={tw("cta-button")} type="button" onClick={() => {
                        setIsLoading(true)
                        setErrorMessage('')
                        setReloadKey((key) => key + 1)
                    }}>
                        Tentar novamente
                    </button>
                </section>
            </main>
        )
    }

    if (isLoading || !user) {
        return <main className={tw("user-main")} tabIndex="-1" aria-busy="true"><output className={tw("user-loading")} aria-live="polite"><span className={tw("user-loading-dot")} aria-hidden="true"></span> Carregando seus dados...</output></main>
    }

    const availableItems = items.filter((item) => item.status === 'AVAILABLE')
    const soldItems = items.filter((item) => item.status === 'SOLD')

    return (
        <main className={tw("user-main dashboard-main")} tabIndex="-1">
            <div className={tw("dashboard-shell")}>
                <section className={tw("dashboard-header")} aria-labelledby="user-title">
                    <div>
                        <p className={tw("eyebrow")}>Painel de controle</p>
                        <h1 id="user-title">Olá, <span className={tw("dashboard-name")}>{user.username}</span>.</h1>
                        <p className={tw("dashboard-intro")}>Acompanhe o movimento da sua operação em um só lugar.</p>
                    </div>
                    <button className={tw("secondary-button")} type="button" onClick={handleLogout}>Sair</button>
                </section>

                <nav className={tw("dashboard-tabs")} aria-label="Navegação do painel">
                    <button className={tw('dashboard-tab', activeTab === 'overview' && 'dashboard-tab-active')}
                            aria-current={activeTab === 'overview' ? 'page' : undefined}
                            type="button" onClick={() => navigateToTab('overview')}>Visão geral
                    </button>
                    <button className={tw('dashboard-tab', activeTab === 'items' && 'dashboard-tab-active')} aria-current={activeTab === 'items' ? 'page' : undefined} type="button"
                            onClick={() => navigateToTab('items')}>Itens
                    </button>
                    <button className={tw('dashboard-tab', activeTab === 'item' && 'dashboard-tab-active')} aria-current={activeTab === 'item' ? 'page' : undefined} type="button"
                            onClick={() => navigateToTab('item')}>Adicionar item
                    </button>
                    <button className={tw('dashboard-tab', (activeTab === 'category' || activeTab === 'categories') && 'dashboard-tab-active')}
                            aria-current={activeTab === 'category' || activeTab === 'categories' ? 'page' : undefined}
                            type="button" onClick={() => navigateToTab('categories')}>Categorias
                    </button>
                </nav>

                {sellingItem && (
                    <SellItemPanel
                        sellingItem={sellingItem}
                        sellPrice={sellPrice}
                        sellDate={sellDate}
                        isSelling={isSelling}
                        sellMessage={sellMessage}
                        onClose={closeSellModal}
                        onSubmit={handleSellSubmit}
                        onPriceChange={(event) => {
                            setSellPrice(event.target.value)
                            setSellMessage(null)
                        }}
                        onDateChange={(event) => {
                            setSellDate(event.target.value)
                            setSellMessage(null)
                        }}
                    />
                )}

                {editingItem && (
                    <EditItemPanel
                        editingItem={editingItem}
                        categories={categories}
                        editItemCategory={editItemCategory}
                        editBuyDate={editBuyDate}
                        editStatus={editStatus}
                        editSellPrice={editSellPrice}
                        editSellDate={editSellDate}
                        isEditing={isEditing}
                        editMessage={editMessage}
                        onClose={closeEditItem}
                        onSubmit={handleEditItemSubmit}
                        onCategoryChange={(event) => {
                            setEditItemCategory(event.target.value)
                            setEditMessage(null)
                        }}
                        onBuyDateChange={(event) => {
                            setEditBuyDate(event.target.value)
                            setEditMessage(null)
                        }}
                        onStatusChange={(event) => {
                            setEditStatus(event.target.value)
                            setEditMessage(null)
                        }}
                        onSellPriceChange={(event) => {
                            setEditSellPrice(event.target.value)
                            setEditMessage(null)
                        }}
                        onSellDateChange={(event) => {
                            setEditSellDate(event.target.value)
                            setEditMessage(null)
                        }}
                    />
                )}

                {activeTab === 'items' && !editingItem && (
                    <ItemList
                        items={items}
                        categories={categories}
                        onEdit={openEditItem}
                        onSell={openSellModal}
                        onDelete={handleDeleteItem}
                        onManageExpenses={openExpenses}
                        onAddNew={() => navigateToTab('item')}
                    />
                )}

                {activeTab === 'overview' && (
                    <OverviewTab
                        user={user}
                        financialSummary={financialSummary}
                        categories={categories}
                        availableItems={availableItems}
                        soldItems={soldItems}
                        onEditItem={openEditItem}
                        onSellItem={openSellModal}
                    />
                )}

                {activeTab === 'item' && <ItemForm categories={categories}
                                                   onItemCreated={(item) => setItems((currentItems) => [...currentItems, { ...item, expenses: [] }])}
                                                   onCategoryCreated={(category) => setCategories((currentCategories) => [...currentCategories, category])}/>}

                {activeTab === 'category' && <CategoryForm categories={categories}
                                                           onCategoryCreated={(category) => setCategories((currentCategories) => [...currentCategories, category])}/>}

                {activeTab === 'categories' && (
                    <CategoryManager
                        categories={categories}
                        items={items}
                        onCategoryCreated={(category) => setCategories((current) => [...current, category])}
                        onCategoryUpdated={handleCategoryUpdated}
                        onCategoryDeleted={(categoryId) => {
                            setCategories((current) => current.filter((category) => category.id !== categoryId))
                        }}
                        onEditItem={openEditItem}
                        onSellItem={openSellModal}
                        onDeleteItem={handleDeleteItem}
                        onManageExpenses={openExpenses}
                    />
                )}

                <AccountSettings
                    user={user}
                    onNavigate={onNavigate}
                    onAccountDeleted={onAccountDeleted}
                />

                {deletingItem && (
                    <DeleteItemDialog
                        item={deletingItem}
                        error={deleteError}
                        isDeleting={isDeleting}
                        onCancel={() => {
                            setDeletingItem(null)
                            setDeleteError(null)
                        }}
                        onConfirm={confirmDeleteItem}
                    />
                )}
                {expensesItem && (
                    <ExpenseManager
                        item={expensesItem}
                        onExpensesChanged={handleExpensesChanged}
                        onClose={() => setExpensesItem(null)}
                    />
                )}
            </div>
        </main>
    )
}

export default UserPage
