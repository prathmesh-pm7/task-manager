import { useEffect, useRef } from 'react'
import './ConfirmDialog.css'

export default function ConfirmDialog({ title, description, busy = false, onCancel, onConfirm }) {
    const dialogRef = useRef(null)

    useEffect(() => {
        const dialog = dialogRef.current
        dialog.showModal()
        return () => { if (dialog.open) dialog.close() }
    }, [])

    return (
        <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-description"
            onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}>
            <h2 id="confirm-title">{title}</h2>
            <p id="confirm-description">{description}</p>
            <div className="confirm-actions">
                <button type="button" autoFocus disabled={busy} onClick={onCancel}>Cancel</button>
                <button type="button" className="confirm-danger" disabled={busy} onClick={onConfirm}>
                    {busy ? 'Deleting…' : 'Delete'}
                </button>
            </div>
        </dialog>
    )
}
