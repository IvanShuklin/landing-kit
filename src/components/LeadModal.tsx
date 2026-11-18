import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { NicheConfig } from '../config'
import { AmoForm } from './AmoForm'
import { LeadForm } from './LeadForm'

interface LeadModalContextValue {
  open: () => void
}

const LeadModalContext = createContext<LeadModalContextValue | null>(null)

export function useLeadModal(): LeadModalContextValue {
  const context = useContext(LeadModalContext)
  if (!context) throw new Error('useLeadModal must be used inside LeadModalProvider')
  return context
}

interface ProviderProps {
  niche: string
  form: NicheConfig['form']
  children: ReactNode
}

export function LeadModalProvider({ niche, form, children }: ProviderProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [openCount, setOpenCount] = useState(0)
  const open = useCallback(() => {
    setIsOpen(true)
    setOpenCount((count) => count + 1)
  }, [])
  const close = useCallback(() => setIsOpen(false), [])
  const value = useMemo(() => ({ open }), [open])

  // Форма amoCRM грузится один раз и после этого остаётся на странице (скрытой),
  // своя форма монтируется заново при каждом открытии, чтобы сбросить состояние.
  const keepMounted = Boolean(form.amo) && openCount > 0

  return (
    <LeadModalContext.Provider value={value}>
      {children}
      {(isOpen || keepMounted) && (
        <LeadModal niche={niche} form={form} isOpen={isOpen} formKey={openCount} onClose={close} />
      )}
    </LeadModalContext.Provider>
  )
}

interface ModalProps {
  niche: string
  form: NicheConfig['form']
  isOpen: boolean
  formKey: number
  onClose: () => void
}

function LeadModal({ niche, form, isOpen, formKey, onClose }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!isOpen) return

    const previousFocus = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const firstInput = dialogRef.current?.querySelector<HTMLElement>('input, select, textarea')
    ;(firstInput ?? dialogRef.current)?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [isOpen, onClose])

  return createPortal(
    <div className="modal" hidden={!isOpen} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal__dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef} tabIndex={-1}>
        <button type="button" className="modal__close" aria-label="Закрыть" onClick={onClose}>
          ×
        </button>
        {form.amo ? (
          <div className="lead-form">
            <h2 className="lead-form__title" id={titleId}>
              {form.title}
            </h2>
            <p className="lead-form__subtitle">{form.subtitle}</p>
            <AmoForm form={form.amo} />
          </div>
        ) : (
          <LeadForm key={formKey} niche={niche} form={form} titleId={titleId} onClose={onClose} />
        )}
      </div>
    </div>,
    document.body,
  )
}
