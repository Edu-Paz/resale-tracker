import { tw } from '../tailwindClasses.js'
import { useState } from 'react'
import { ApiError, createCategory, createItem } from '../services/api'
import { getToken } from '../services/session'
import { getTodayLocalDate, validateDateNotFuture, validatePositiveValue, validateUrl, validateVisibleText } from '../utils/formValidation'

function getFormErrorMessage(error) {
  if (error instanceof ApiError) return error.message
  return 'Não foi possível concluir a operação. Tente novamente.'
}

function ItemForm({ categories, onItemCreated, onCategoryCreated }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formMessage, setFormMessage] = useState(null)
  const [quickCategoryOpen, setQuickCategoryOpen] = useState(false)
  const [quickCategoryName, setQuickCategoryName] = useState('')
  const [itemCategory, setItemCategory] = useState('')
  const [buyDate, setBuyDate] = useState('')

  async function handleQuickCategorySubmit() {
    if (isSubmitting) return
    const nameError = validateVisibleText(quickCategoryName, 'um nome de categoria')
    if (nameError) {
      setFormMessage({ type: 'error', text: nameError })
      return
    }

    setIsSubmitting(true)
    setFormMessage(null)
    try {
      const category = await createCategory(getToken(), { name: quickCategoryName.trim() })
      onCategoryCreated(category)
      setItemCategory(String(category.id))
      setQuickCategoryName('')
      setQuickCategoryOpen(false)
      setFormMessage({ type: 'success', text: 'Categoria criada e selecionada.' })
    } catch (error) {
      setFormMessage({
        type: 'error',
        text: error instanceof ApiError && error.status === 422
          ? 'Já existe uma categoria com esse nome.'
          : getFormErrorMessage(error),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    const form = event.currentTarget
    const formData = new FormData(form)
    const name = formData.get('name')
    const nameError = validateVisibleText(name, 'um nome para o item')
    if (nameError) {
      setFormMessage({ type: 'error', text: nameError })
      return
    }

    const buyPriceValue = formData.get('buyPrice')
    const priceError = validatePositiveValue(buyPriceValue, 'preço de compra')
    if (priceError) {
      setFormMessage({ type: 'error', text: priceError })
      return
    }
    const dateError = validateDateNotFuture(buyDate, 'compra')
    if (dateError) {
      setFormMessage({ type: 'error', text: dateError })
      return
    }
    if (!Number.isInteger(Number(formData.get('categoryId'))) || Number(formData.get('categoryId')) <= 0) {
      setFormMessage({ type: 'error', text: 'Selecione uma categoria válida.' })
      return
    }
    const imgUrl = formData.get('imgUrl').trim()
    const imgUrlError = validateUrl(imgUrl, 'a imagem')
    if (imgUrlError) {
      setFormMessage({ type: 'error', text: imgUrlError })
      return
    }

    const item = {
      name: name.trim(),
      buyPrice: Number(buyPriceValue),
      buyDate,
      categoryId: Number(formData.get('categoryId')),
    }
    if (imgUrl) item.imgUrl = imgUrl

    setIsSubmitting(true)
    setFormMessage(null)
    try {
      const newItem = await createItem(getToken(), item)
      onItemCreated(newItem)
      setFormMessage({ type: 'success', text: 'Item adicionado ao estoque.' })
      form.reset()
      setItemCategory('')
      setBuyDate('')
    } catch (error) {
      setFormMessage({ type: 'error', text: getFormErrorMessage(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className={tw("dashboard-panel form-panel")} aria-labelledby="new-item-title">
      <div className={tw("panel-heading")}><div><p className={tw("eyebrow")}>Estoque</p><h2 id="new-item-title">Adicionar item</h2></div></div>
      <form className={tw("dashboard-form")} onSubmit={handleSubmit} noValidate>
        <label>Nome do item<input name="name" placeholder="Ex.: Jaqueta jeans" required /></label>
        <div className={tw("form-grid")}>
          <label>Preço de compra<input name="buyPrice" type="number" min="0.01" step="0.01" placeholder="0,00" required /></label>
          <label>Data da compra<input name="buyDate" type="date" lang="pt-BR" max={getTodayLocalDate()} value={buyDate} onChange={(event) => { setBuyDate(event.target.value); setFormMessage(null) }} required /></label>
        </div>
        <label>Imagem <span className={tw("optional-label")}>(opcional)</span><input name="imgUrl" type="url" placeholder="https://..." /></label>
        <label>Categoria
          <div className={tw("category-select-row")}>
            <select name="categoryId" value={itemCategory} onChange={(event) => setItemCategory(event.target.value)} required>
              <option value="" disabled>Selecione uma categoria</option>
              {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </select>
            <button className={tw("inline-action")} type="button" onClick={() => setQuickCategoryOpen((open) => !open)}>{quickCategoryOpen ? 'Fechar' : '+ Nova categoria'}</button>
          </div>
        </label>
        {quickCategoryOpen && <div className={tw("quick-category")}><label>Nome da nova categoria<input value={quickCategoryName} onChange={(event) => setQuickCategoryName(event.target.value)} placeholder="Ex.: Calçados" required /></label><button className={tw("secondary-button")} type="button" onClick={handleQuickCategorySubmit} disabled={isSubmitting}>Criar categoria</button></div>}
        {formMessage && <output className={tw(`form-message form-${formMessage.type}`)} role={formMessage.type === 'error' ? 'alert' : undefined}>{formMessage.text}</output>}
        <button className={tw("cta-button")} type="submit" disabled={isSubmitting || categories.length === 0}>{isSubmitting ? 'Salvando...' : 'Adicionar ao estoque'}</button>
        {categories.length === 0 && <p className={tw("form-hint")}>Crie uma categoria antes de adicionar um item.</p>}
      </form>
    </section>
  )
}

export default ItemForm
