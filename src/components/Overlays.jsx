import { useEffect, useId, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { X } from 'lucide-react'
import { t } from '../i18n'

// Native accessible <dialog> Drawer and Modal built on Sorte no Play CSS tokens (no AntD runtime chunk).
export function ThemedDrawer({
    title,
    size = 'min(86vw, 340px)',
    open = false,
    onClose,
    afterOpenChange,
    destroyOnHidden = false,
    rootClassName = '',
    closeIcon,
    children,
}) {
    const ref = useRef(null)
    const titleId = useId()
    const prevOpen = useRef(open)

    useEffect(() => {
        const dialog = ref.current
        if (!dialog) return
        if (open && !dialog.open) dialog.showModal()
        else if (!open && dialog.open) dialog.close()
        if (prevOpen.current !== open) {
            prevOpen.current = open
            afterOpenChange?.(open)
        }
    }, [open, afterOpenChange])

    return (
        <dialog
            ref={ref}
            className={`ds-drawer ${rootClassName}`.trim()}
            style={{ inlineSize: size }}
            aria-labelledby={title ? titleId : undefined}
            onCancel={(event) => {
                event.preventDefault()
                onClose?.()
            }}
            onClick={(event) => {
                if (event.target === ref.current) onClose?.()
            }}
        >
            {(!destroyOnHidden || open) && (
                <div className="ds-drawer__inner">
                    <div className="ds-dialog__header">
                        <div id={titleId} className="ds-dialog__title">{title}</div>
                        <button type="button" className="ds-dialog__close" aria-label={t('nav.closeMenu')} onClick={onClose}>
                            {closeIcon ?? <X size={18} aria-hidden="true" />}
                        </button>
                    </div>
                    <div className="ds-drawer__body">{children}</div>
                </div>
            )}
        </dialog>
    )
}

export function ThemedModal({
    className = '',
    open = false,
    onCancel,
    title,
    destroyOnHidden = false,
    width = 440,
    children,
}) {
    const ref = useRef(null)
    const titleId = useId()

    useEffect(() => {
        const dialog = ref.current
        if (!dialog) return
        if (open && !dialog.open) dialog.showModal()
        else if (!open && dialog.open) dialog.close()
    }, [open])

    return (
        <dialog
            ref={ref}
            className={`ds-dialog ${className}`.trim()}
            style={{ inlineSize: typeof width === 'number' ? `min(calc(100vw - 24px), ${width}px)` : width }}
            aria-labelledby={title ? titleId : undefined}
            onCancel={(event) => {
                event.preventDefault()
                onCancel?.()
            }}
            onClick={(event) => {
                if (event.target === ref.current) onCancel?.()
            }}
        >
            {(!destroyOnHidden || open) && (
                <div className="ds-dialog__inner">
                    {title && (
                        <div className="ds-dialog__header">
                            <h2 id={titleId} className="ds-dialog__title">{title}</h2>
                            <button type="button" className="ds-dialog__close" aria-label={t('common.close')} onClick={onCancel}>
                                <X size={18} aria-hidden="true" />
                            </button>
                        </div>
                    )}
                    <div className="ds-dialog__body">{children}</div>
                </div>
            )}
        </dialog>
    )
}

export function confirmWithTheme({ title, content, okText, cancelText, okButtonProps, onOk }) {
    return new Promise((resolve) => {
        const host = document.createElement('div')
        document.body.appendChild(host)
        const root = createRoot(host)

        const cleanup = (accepted) => {
            root.unmount()
            host.remove()
            resolve(accepted)
        }

        function ConfirmDialog() {
            const ref = useRef(null)
            const titleId = useId()
            useEffect(() => {
                const dialog = ref.current
                if (dialog && !dialog.open) dialog.showModal()
            }, [])

            const handleOk = async () => {
                try {
                    await onOk?.()
                } finally {
                    cleanup(true)
                }
            }

            return (
                <dialog
                    ref={ref}
                    className="ds-dialog"
                    style={{ inlineSize: 'min(calc(100vw - 24px), 440px)' }}
                    aria-labelledby={titleId}
                    onCancel={(event) => {
                        event.preventDefault()
                        cleanup(false)
                    }}
                    onClick={(event) => {
                        if (event.target === ref.current) cleanup(false)
                    }}
                >
                    <div className="ds-dialog__inner">
                        <div className="ds-dialog__header">
                            <h2 id={titleId} className="ds-dialog__title">{title}</h2>
                            <button type="button" className="ds-dialog__close" aria-label={t('common.close')} onClick={() => cleanup(false)}>
                                <X size={18} aria-hidden="true" />
                            </button>
                        </div>
                        <div className="ds-dialog__body">
                            <p>{content}</p>
                        </div>
                        <div className="ds-dialog__footer">
                            <button type="button" className="button button--ghost button--small" onClick={() => cleanup(false)}>
                                {cancelText ?? t('common.cancel')}
                            </button>
                            <button
                                type="button"
                                className={`button button--small ${okButtonProps?.danger ? 'button--danger' : 'button--primary'}`}
                                onClick={handleOk}
                            >
                                {okText ?? t('common.confirm')}
                            </button>
                        </div>
                    </div>
                </dialog>
            )
        }

        root.render(<ConfirmDialog />)
    })
}
