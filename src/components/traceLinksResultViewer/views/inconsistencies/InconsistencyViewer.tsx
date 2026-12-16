import {useInconsistencyContext} from "@/contexts/HighlightInconsistencyContext";
import TooltipInstruction from "@/components/traceLinksResultViewer/TooltipInstruction";
import React, {useMemo, useState} from "react";
import {
    InconsistencyItemDisplay
} from "@/components/traceLinksResultViewer/views/inconsistencies/viewer/InconsistencyItemDisplay";
import {
    InconsistencyType,
    TextEntityAbsentFromModelInconsistency,
    ModelEntityAbsentFromTextInconsistency
} from "@/components/traceLinksResultViewer/views/inconsistencies/dataModel/Inconsistency";
import DownloadFileComponent from "@/util/DownloadFileComponent";
import LoadingMessage, {ErrorMessage} from "@/components/traceLinksResultViewer/Loading";

interface InconsistencyViewerProps {
    headerOffset?: number;
}

export default function InconsistencyViewer({headerOffset = 10}: InconsistencyViewerProps) {
    const {inconsistencies, loading, error} = useInconsistencyContext();
    const [filterType, setFilterType] = useState<InconsistencyType | "All">("All");

    const prepareDataToExport = () => {
        const dataToExport = {inconsistencies};
        return JSON.stringify(dataToExport, null, 2);
    }

    const filteredAndSorted = useMemo(() => {
        let filtered = inconsistencies;

        if (filterType !== "All") {
            filtered = inconsistencies.filter(inc => inc.type === filterType);
        }

        return filtered.slice().sort((a, b) => {
            // Type first
            const typeCompare = a.type.localeCompare(b.type);
            if (typeCompare !== 0) return typeCompare;

            // Sentence number (only for TextEntityAbsentFromModelInconsistency)
            if (a instanceof TextEntityAbsentFromModelInconsistency && b instanceof TextEntityAbsentFromModelInconsistency) {
                const sentenceCompare = a.sentenceNumber - b.sentenceNumber;
                if (sentenceCompare !== 0) return sentenceCompare;
            }

            // Model element ID (only for ModelEntityAbsentFromTextInconsistency)
            if (a instanceof ModelEntityAbsentFromTextInconsistency && b instanceof ModelEntityAbsentFromTextInconsistency) {
                const idCompare = a.modelElementId.localeCompare(b.modelElementId);
                if (idCompare !== 0) return idCompare;
            }

            // Fallback: Reason
            return a.reason.localeCompare(b.reason);
        });
    }, [inconsistencies, filterType]);

    const setFilterTypeFromString = (value: string) => {
        if (value === "All") {
            setFilterType("All");
        } else {
            const type = InconsistencyType[value as keyof typeof InconsistencyType];
            if (type) {
                setFilterType(type);
            } else {
                console.warn(`Unknown inconsistency type: ${value}`);
            }
        }
    }

    if (error) {
        return <ErrorMessage error={error}/>;
    }

    if (loading) {
        return <LoadingMessage title={"Generating inconsistencies, this may take a few moments..."}/>;
    }

    if (!loading && inconsistencies.length === 0) {
        return <LoadingMessage title={"No inconsistencies found."}/>;

    }

    return (
        <div className="px-2 pb-2">
            {/* Sticky Top Bar */}
            <div
                className={`sticky flex justify-between items-start bg-page z-10 border-b px-2 pt-2`}
                style={{top: `calc(var(--spacing) * ${headerOffset})`}}>

                <div className="w-full">

                    <div className="flex flex-wrap justify-between items-center gap-1 mb-2">
                        <div className="flex-1">
                            <label className="text-sm text-ink-muted">Filter by: </label>

                            <select
                                value={filterType}
                                onChange={(e) => setFilterTypeFromString(e.target.value)}
                                className={`border-line-strong rounded-sm px-2 py-1 pr-8 focus:ring-2 focus:outline-hidden text-sm`}
                            >
                                <option value="All">All Types</option>
                                <option value={InconsistencyType.TextEntityAbsentFromModel}>Text Entity Absent From Model
                                </option>
                                <option value={InconsistencyType.ModelEntityAbsentFromText}>Model Entity Absent From Text
                                </option>
                            </select>
                        </div>
                        <DownloadFileComponent
                            fileName={"inconsistencies.json"}
                            prepareDataToExport={prepareDataToExport}
                            title={"Download Inconsistencies"}
                        />

                    </div>
                </div>
            </div>

            {/* List of Inconsistencies */}
            <ul className="space-y-2 max-h-full overflow-y-auto pt-2">
                {filteredAndSorted.map((inconsistency, index) => (
                    <li key={index}>
                        <InconsistencyItemDisplay inconsistency={inconsistency}/>
                    </li>
                ))}
            </ul>

            <div className="z-10">
                <TooltipInstruction
                    title="Instructions"
                    position="bottom-right"
                    instructions={[
                        {
                            keyCombo: "Click",
                            description: "Highlight Inconsistency. An inconsistency can be two things: " +
                                "1) A sentence in the documentation, which is not represented in the architecture model, or " +
                                "2) An element in the architecture model, which cannot be fitted with a sentence in the documentation."
                        },
                    ]}
                />
            </div>

        </div>
    );
}