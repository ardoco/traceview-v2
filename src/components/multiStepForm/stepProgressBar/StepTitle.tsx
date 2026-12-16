interface StepTitleProps {
    title: string;
    active: boolean;
    // Steps that cannot be selected yet
    muted?: boolean;
}

export default function StepTitle({title, active, muted}: StepTitleProps) {
    return (
        <span
            className={`block text-sm sm:text-lg font-medium text-center ${
                active
                    ? "text-accent"
                    : muted ? "text-ink-faint" : "text-ink-muted"
            }`}
        >
            {title}
        </span>
    );
}
