import React from "react";
import {
    Inconsistency,
    InconsistencyType,
    TextEntityAbsentFromModelInconsistency,
    ModelEntityAbsentFromTextInconsistency
} from "@/components/traceLinksResultViewer/views/inconsistencies/dataModel/Inconsistency";
import {useInconsistencyContext} from "@/contexts/HighlightInconsistencyContext";
import {useHighlightContext} from "@/contexts/HighlightTracelinksContextType";
import clsx from "clsx";
import {DisplayOption} from "@/components/dataTypes/DisplayOption";


export function InconsistencyItemDisplay({inconsistency}: { inconsistency: Inconsistency }) {
    const {highlightedInconsistencies, highlightSingleInconsistency} = useInconsistencyContext()
    const {resetHighlightedTraceLinks, lastClickedSource} = useHighlightContext()
    const showSentenceNumber = inconsistency.type === InconsistencyType.TextEntityAbsentFromModel;
    const showModelElement = inconsistency.type === InconsistencyType.ModelEntityAbsentFromText;
    const isSource = lastClickedSource?.type === DisplayOption.INCONSISTENCIES && lastClickedSource?.id === inconsistency.id;

    if (!inconsistency) {
        return null;
    }

    const isHighlighted = highlightedInconsistencies.includes(inconsistency);

    return (
        <button
            type="button"
            aria-pressed={isHighlighted}
            className={clsx("block w-full text-left p-2 border rounded-lg transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isHighlighted ? "bg-highlight-inconsistency" : "bg-highlight-none hover:bg-surface-2",
                isSource && "border-2 border-highlight-inconsistency-text shadow-highlight-inconsistency-text",
            )}
            onClick={() => {
                resetHighlightedTraceLinks()
                highlightSingleInconsistency(inconsistency)
            }}
        >
            <span className="block text-ink"><strong>Type: </strong>{inconsistency.type}</span>

            {showSentenceNumber && (
                <span className="block text-ink">
                    <strong>Sentence: </strong>
                    {(inconsistency as TextEntityAbsentFromModelInconsistency).sentenceNumber?.toString() || "N/A"}
                </span>
            )}

            {showModelElement && (
                <span className="block text-ink">
                    <strong>Model Id: </strong>
                    {(inconsistency as ModelEntityAbsentFromTextInconsistency).modelElementId?.toString() || "N/A"}
                </span>
            )}

            <span className="block text-ink">
                <strong>Reason: </strong>
                {inconsistency.reason || "No reason provided"}
            </span>
        </button>
    )
}
