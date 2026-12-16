'use client'

import React from "react";

import {DisplayInformationQuestionMark} from "@/components/DisplayInformationQuestionMark";

interface InconsistencyCheckboxProps {
    checked: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    disabled: boolean;
}

/**
 * A styled checkbox component with a label and an informational tooltip,
 * designed for finding inconsistencies.
 */
export default function InconsistencyCheckbox({checked, onChange, disabled}: InconsistencyCheckboxProps) {
    return (
        <label className={`flex items-center gap-3 p-3 border rounded-lg w-full ${
            !disabled
                ? "border-line cursor-pointer hover:border-line-strong"
                : "border-line cursor-not-allowed "
        }`}>
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                className="h-4 w-4 text-accent focus:ring-accent rounded-sm border-line-strong disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className={`block text-sm font-medium ${!disabled ? 'text-ink' : 'text-ink-faint'}`}>
                Find Inconsistencies
            </span>

            <DisplayInformationQuestionMark
                title={"Inconsistencies"}
                descriptionToRender={
                    <div>
                        <p>When selected, ARDoCo additionally finds inconsistencies between the documentation and the
                            architecture model.</p>
                        <p className="mt-2">An inconsistency can be:</p>
                        <ul className="list-disc list-inside pl-2">
                            <li>A sentence in the documentation not represented in the architecture model.</li>
                            <li>An element in the architecture model not described in the documentation.</li>
                        </ul>
                        <p className="mt-2 font-semibold text-accent">This option is available when
                            documentation and an architecture model are uploaded.</p>
                        <p className="mt-2">For approaches other than SWATTR, the inconsistencies come from a separate
                            SAD-SAM analysis and may differ slightly from the shown trace links.</p>
                    </div>
                }
                disabled={disabled}
            />
        </label>
    );
}
