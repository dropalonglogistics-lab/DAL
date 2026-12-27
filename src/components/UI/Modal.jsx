'use client';

import React, { useEffect, useCallback, useId } from 'react';
import { X } from 'lucide-react';
import styles from './Modal.module.css';

export default function Modal({ isOpen, onClose, title, children, size = 'md', style = {} }) {
    const titleId = useId();

    const handleKeyDown = useCallback(
        (e) => {
            if (e.key === 'Escape') onClose?.();
        },
        [onClose]
    );

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, handleKeyDown]);

    if (!isOpen) return null;

    const sizeClass = styles[size] || styles.md;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.backdrop} aria-hidden="true" />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                onClick={(e) => e.stopPropagation()}
                className={`${styles.panel} ${sizeClass}`}
                style={style}
            >
                <div className={styles.header}>
                    {title && (
                        <h3 id={titleId} className={styles.title}>
                            {title}
                        </h3>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className={styles.closeBtn}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}
