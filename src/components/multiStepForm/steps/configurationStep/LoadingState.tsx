export default function LoadingState() {
    return (
        <div className="text-center text-ink-muted p-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ink mx-auto"></div>
            <p className="mt-4">Loading Trace Link Configuration...</p>
        </div>
    );
}
