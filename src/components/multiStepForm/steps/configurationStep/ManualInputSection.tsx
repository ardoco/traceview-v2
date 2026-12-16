import React from 'react';
import TextInput from "@/components/inputComponents/TextInput";
import {useFormContext} from "@/contexts/ProjectUploadContext";
import {Button} from "@headlessui/react";
import DownLoadFileComponent from "@/util/DownloadFileComponent";

interface Props {
    onReset: () => void;
}

const formatKey = (key: string): string => {
    return key
        .replace(/::/g, ': ')
        .trim()
        .split(' ')
        .map(word => (word.toLowerCase() === 'url' ? 'URL' : word.charAt(0).toUpperCase() + word.slice(1)))
        .join(' ');
};

export default function ManualInputSection({onReset}: Props) {
    const {updateFormData, formData} = useFormContext();

    const handleChange = (key: string, newValue: string) => {
        if (formData.traceLinkConfiguration) {
            updateFormData({
                traceLinkConfiguration: {
                    ...formData.traceLinkConfiguration,
                    [key]: newValue
                }
            });
        }
    };

    return (
        <div className="bg-surface w-full max-w-4xl p-6 rounded-lg border border-line">
            <h4 className="text-md font-semibold text-ink mb-4 text-center">Edit Configuration Parameters</h4>
            <div className="flex justify-end mb-4">

                {/*Download File Button*/}
                <div className="flex items-center px-3 mr-1 hover:bg-danger-dim">
                    <DownLoadFileComponent
                        fileName="ardoco_configuration.json"
                        prepareDataToExport={() => {
                            return JSON.stringify(formData.traceLinkConfiguration, null, 2)
                        }}
                        title="Download Configuration"
                    />
                </div>

                {/*Reset Configuration Button*/}
                <Button
                    onClick={onReset}
                    className="px-3 py-1.5 bg-surface-3 text-ink rounded-lg text-sm font-semibold hover:bg-line-strong transition-colors duration-200"
                >
                    Reset to Default
                </Button>
            </div>
            <div className="flex flex-col space-y-3">
                {formData.traceLinkConfiguration && Object.keys(formData.traceLinkConfiguration).length > 0 ? (
                    Object.entries(formData.traceLinkConfiguration).map(([key, value]) => (
                        <div key={key}
                             className="flex flex-col sm:flex-row items-start sm:items-center py-2 border-b border-line last:border-b-0">
                            <label htmlFor={`config-${key}`}
                                   className="font-medium text-ink w-full sm:w-1/2 shrink-0 pr-4">
                                {formatKey(key)}:
                            </label>
                            <div className="w-full sm:w-1/2">
                                <TextInput
                                    id={`config-${key}`}
                                    value={String(value ?? '')}
                                    onChange={e => handleChange(key, e.target.value)}
                                />
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="text-center text-ink-muted italic">No custom settings loaded.</p>
                )}
            </div>
        </div>
    );
}
