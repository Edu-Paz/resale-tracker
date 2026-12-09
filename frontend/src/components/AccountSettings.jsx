import { useState } from 'react'
import { ApiError, deleteUser } from '../services/api'
import { getToken } from '../services/session'
import { useDialogAccessibility } from '../hooks/useDialogAccessibility'
import { tw } from '../tailwindClasses.js'
import AppLink from './AppLink'
import { routes } from '../routes/appRoutes'

function AccountSettings({ user, onNavigate, onAccountDeleted }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const dialogRef = useDialogAccessibility(
    () => {
      if (!isDeleting) closeDialog()
    },
    isDeleting,
    isDialogOpen,
  )

  function closeDialog() {
    setIsDialogOpen(false)
    setConfirmation('')
    setErrorMessage('')
  }

  async function handleDeleteAccount() {
    if (confirmation !== 'EXCLUIR' || isDeleting) return

    setIsDeleting(true)
    setErrorMessage('')
    try {
      await deleteUser(getToken(), user.id)
      onAccountDeleted()
    } catch (error) {
      setErrorMessage(error instanceof ApiError
        ? error.message
        : 'Não foi possível excluir a conta. Verifique sua conexão e tente novamente.')
      setIsDeleting(false)
    }
  }

  return (
    <section className={tw('account-settings')} aria-labelledby="account-settings-title">
      <div>
        <p className={tw('eyebrow')}>Conta</p>
        <h2 id="account-settings-title" className={tw('account-settings-title')}>Privacidade e controle</h2>
        <p className={tw('account-settings-description')}>
          Consulte como os dados do beta são tratados ou exclua sua conta e os dados associados.
        </p>
      </div>
      <div className={tw('account-settings-actions')}>
        <AppLink href={routes.privacy} onNavigate={onNavigate} className={tw('secondary-button')}>
          Privacidade e termos
        </AppLink>
        <button
          className={tw('destructive-button')}
          type="button"
          onClick={() => setIsDialogOpen(true)}
        >
          Excluir minha conta
        </button>
      </div>

      {isDialogOpen && (
        <div
          ref={dialogRef}
          className={tw('modal-backdrop')}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          tabIndex="-1"
          onClick={() => !isDeleting && closeDialog()}
        >
          <section className={tw('modal-dialog')} onClick={(event) => event.stopPropagation()}>
            <p className={tw('eyebrow')}>Ação permanente</p>
            <h3 id="delete-account-title">Excluir a conta de {user.username}?</h3>
            <p>
              Ao confirmar, sua conta, categorias, itens e despesas serão removidos imediatamente da base principal.
              A exclusão é definitiva e não pode ser desfeita pelo aplicativo. Cópias de segurança dos provedores
              podem permanecer até expirarem conforme os prazos de retenção deles.
            </p>
            {errorMessage && (
              <output className={tw('form-message form-error')} role="alert">
                {errorMessage}
              </output>
            )}
            <label className={tw('account-confirmation-label')} htmlFor="delete-account-confirmation">
              Digite <strong>EXCLUIR</strong> para confirmar
              <input
                id="delete-account-confirmation"
                className={tw('account-confirmation-input')}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
                disabled={isDeleting}
              />
            </label>
            <div className={tw('modal-actions')}>
              <button
                className={tw('secondary-button')}
                type="button"
                onClick={closeDialog}
                disabled={isDeleting}
              >
                Cancelar
              </button>
              <button
                className={tw('destructive-button', 'destructive-button--fill')}
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting || confirmation !== 'EXCLUIR'}
              >
                {isDeleting ? 'Excluindo...' : 'Excluir permanentemente'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default AccountSettings
