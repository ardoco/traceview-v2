'use client'

interface Props {
    text: string;
    onButtonClicked?: () => void;
    disabled?: boolean;
}


function Button({text, onButtonClicked, disabled}: Props) {
    return (
        <button
            disabled={disabled}
            className="flex items-center justify-center gap-x-6 bg-accent text-on-accent font-semibold p-2 px-4 rounded-lg
            border border-accent transition-colors enabled:hover:bg-accent-strong enabled:hover:border-accent-strong
            disabled:bg-surface-3 disabled:border-line disabled:text-ink-faint"
            onClick={onButtonClicked}>{text}
        </button>
    );
}

export default Button;