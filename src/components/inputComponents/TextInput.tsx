'use client'

interface TextInputProps {
    id?: string;
    placeholderText?: string;
    value?: string;
    onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function TextInput({id, placeholderText, value, onChange}: TextInputProps) {
    return (
        <input
            id={id}
            type="text"
            value={value}
            onChange={onChange}
            placeholder={placeholderText}
            className="w-full p-3 border border-line rounded-lg text-sm focus:ring-2 focus:ring-accent "
        />
    );
}


