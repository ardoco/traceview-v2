'use client';

import {useState} from 'react';
import {Dialog, DialogPanel, DialogTitle} from '@headlessui/react';
import {useApiAddressContext} from '@/contexts/ApiAddressContext';

interface EditApiAddressModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function EditApiAddressModal({isOpen, onClose}: EditApiAddressModalProps) {
    const {setApiAddress, apiAddress} = useApiAddressContext();
    const [input, setInput] = useState(apiAddress ?? "");
    const [warningMessage, setWarningMessage] = useState('');

    const handleClose = () => {
        setInput(apiAddress ?? "");
        setWarningMessage('');
        onClose();
    };

    // Keep the input in sync when the stored address changes (adjusting state during render,
    // see https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)
    const [prevApiAddress, setPrevApiAddress] = useState(apiAddress);
    if (prevApiAddress !== apiAddress) {
        setPrevApiAddress(apiAddress);
        setInput(apiAddress ?? "");
    }

    const handleSave = async () => {
        if (!input.trim()) {
            setWarningMessage('URL cannot be empty.');
            return;
        }
        try {
            // Check if the URL format is valid
            new URL(input);
        } catch {
            setWarningMessage('Please enter a valid URL format (e.g., http://example.com).');
            return;
        }

        // Attempt to save the address
        const isSuccess = await setApiAddress(input);

        if (isSuccess) {
            handleClose();
        } else {
            setWarningMessage('Could not connect to the API at this address.');
        }
    };

    return (
        <Dialog as="div" className="relative z-[100]" open={isOpen} onClose={handleClose}>
            <div className="fixed inset-0 bg-black/60"/>
            <div className="fixed inset-0 overflow-y-auto">
                <div className="flex min-h-full items-center justify-center p-4 text-center">
                    <DialogPanel
                        className="w-full max-w-md transform overflow-hidden rounded-lg border border-line bg-surface p-6 text-left align-middle shadow-xl transition-all">
                        <DialogTitle as="h3" className="text-lg font-medium leading-6 text-ink">
                            Edit API Server Address
                        </DialogTitle>
                        <div className="mt-4">
                            <p className="text-sm text-ink-muted">
                                Enter the base URL for the ARDoCo REST API.
                            </p>
                            <input
                                type="url"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="mt-2 block w-full rounded-md border-line-strong focus:border-accent focus:ring-accent sm:text-sm"
                            />

                            {warningMessage && (
                                <p className="mt-2 text-sm text-danger">
                                    {warningMessage}
                                </p>
                            )}
                        </div>
                        <div className="mt-6 flex justify-end gap-x-3">
                            <button type="button"
                                    className="rounded-md bg-surface-2 px-4 py-2 text-sm font-medium text-ink hover:bg-surface-3"
                                    onClick={handleClose}>
                                Cancel
                            </button>
                            <button type="button"
                                    className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-strong focus:outline-hidden"
                                    onClick={handleSave}>
                                Save
                            </button>
                        </div>
                    </DialogPanel>
                </div>
            </div>
        </Dialog>
    );
}