
import {
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from "react";
import {
    getAdminAuthHeaders,
    parseBackendResponse,
} from "../../auth/adminAuth";
import type { NavTab } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
// @ts-ignore - CSS imports are handled by the Vite bundler.
import "../../styles/Ranking.css";



type RankingView = "priority" | "rating" | "performance";

type Provider = {
    id: number;
    name: string;
    category: string;
    priorityScore: number;
    rating: number;
    avgMinutes: number;
    calls: number;
    repeatRate: number;
    performanceScore: number;
};

type RankingCardProps = {
    provider: Provider;
    rank: number;
    activeView: RankingView;
};

type RankingWeights = {
    rating: number;
    averageTime: number;
    calls: number;
    repeatRate: number;
};

type RankingWeightDraft = Record<
    keyof RankingWeights,
    string
>;




const rankingViews: {
    id: RankingView;
    label: string;
}[] = [
    { id: "priority", label: "Priority" },
    { id: "rating", label: "Rating" },
    { id: "performance", label: "Performance" },
];

const defaultWeights: RankingWeights = {
    rating: 40,
    averageTime: 20,
    calls: 20,
    repeatRate: 20,
};

const weightFields: {
    key: keyof RankingWeights;
    label: string;
}[] = [
    { key: "rating", label: "Customer rating" },
    { key: "averageTime", label: "Average time" },
    { key: "calls", label: "Calls" },
    { key: "repeatRate", label: "Repeat rate" },
];

function calculatePriorityScore(
    provider: Provider,
    weights: RankingWeights,
    maxCalls: number,
    maxAverageMinutes: number,
) {
    const ratingScore = (provider.rating / 5) * 100;
    const averageTimeScore =
        maxAverageMinutes > 0
            ? (provider.avgMinutes / maxAverageMinutes) * 100
            : 0;
    const callsScore =
        maxCalls > 0 ? (provider.calls / maxCalls) * 100 : 0;

    return Math.round(
        ratingScore * (weights.rating / 100) +
            averageTimeScore * (weights.averageTime / 100) +
            callsScore * (weights.calls / 100) +
            provider.repeatRate * (weights.repeatRate / 100)
    );
}

function toProvider(
    raw: Record<string, unknown>,
    index: number
): Provider {
    const priorityScore = Number(raw.priorityScore ?? 0);
    return {
        id: index + 1,
        name: String(raw.name ?? "Unknown astrologer"),
        category: String(raw.level ?? "Provider"),
        priorityScore,
        rating: Number(raw.rating ?? 0),
        avgMinutes: Number(raw.avgCallMinutes ?? 0),
        calls: Number(raw.totalCalls ?? 0),
        repeatRate: 0,
        performanceScore: priorityScore,
    };
}



function RankingCard({
    provider,
    rank,
    activeView,
}: RankingCardProps) {

   
    const scoreInfo = (() => {

        switch (activeView) {

            case "rating":
                return {
                    label: "Customer rating",
                    value: provider.rating.toFixed(1),
                    progress: (provider.rating / 5) * 100,
                };

            case "performance":
                return {
                    label: "Performance index",
                    value: String(provider.performanceScore),
                    progress: provider.performanceScore,
                };

            default:
                return {
                    label: "Priority score",
                    value: String(provider.priorityScore),
                    progress: provider.priorityScore,
                };
        }

    })();


    const scoreColor =
        scoreInfo.progress >= 90
            ? "#006A63"
            : scoreInfo.progress >= 80
                ? "#C9971A"
                : "#B45309";


    // Metrics displayed in every card.
    const metrics = [
        {
            label: "Rating",
            value: provider.rating.toFixed(1),
        },
        {
            label: "Avg. time",
            value: `${provider.avgMinutes.toFixed(1)}m`,
        },
        {
            label: "Calls",
            value: provider.calls.toLocaleString("en-IN"),
        },
        {
            label: "Repeat",
            value: `${provider.repeatRate}%`,
        },
    ];


    return (
        <article className="rankingCard">

            {/* Card header */}
            <div className="rankingCardTop">

                <div className="providerIdentity">

                    <span
                        className={`rankNumber ${
                            rank === 1 ? "topRank" : ""
                        }`}
                        aria-label={`Rank ${rank}`}
                    >
                        {rank}
                    </span>

                    <div className="providerNameBlock">
                        <h3>{provider.name}</h3>
                        <p>{provider.category}</p>
                    </div>

                </div>


                {/* Circular score */}
                <div className="scoreGroup">

                    <div
                        className="scoreRing"
                        style={{
                            background: `conic-gradient(
                                ${scoreColor}
                                0deg
                                ${scoreInfo.progress * 3.6}deg,
                                #F1ECE3
                                ${scoreInfo.progress * 3.6}deg
                                360deg
                            )`,
                        }}
                        role="img"
                        aria-label={`${scoreInfo.label}: ${scoreInfo.value}`}
                    >
                        <span>{scoreInfo.value}</span>
                    </div>

                    <div className="scoreDescription">
                        <span>{scoreInfo.label}</span>
                        <strong>{scoreInfo.value}</strong>
                    </div>

                </div>

            </div>


            {/* Provider metrics */}
            <div className="providerMetrics">

                {metrics.map((metric) => (

                    <div
                        className="metricItem"
                        key={metric.label}
                    >
                        <span className="metricLabel">
                            {metric.label}
                        </span>

                        <strong className="metricValue">
                            {metric.value}
                        </strong>
                    </div>

                ))}

            </div>

        </article>
    );
}


// ==========================================
// 5. MAIN RANKING SCREEN
// ==========================================

interface RankingProps {
    onNavigate: (tab: NavTab) => void;
    onLogout: () => void;
    liveCount: number;
}

export default function Ranking({ onNavigate, onLogout, liveCount }: RankingProps) {

    const [providers, setProviders] = useState<Provider[]>([]);
    const [flaggedCount, setFlaggedCount] = useState(0);
    const [error, setError] = useState("");

    const [activeView, setActiveView] =
        useState<RankingView>("priority");

    const [showFormula, setShowFormula] =
        useState(false);

    const [weights, setWeights] =
        useState<RankingWeights>(defaultWeights);

    const [weightDraft, setWeightDraft] =
        useState<RankingWeightDraft>(() => ({
            rating: String(defaultWeights.rating),
            averageTime: String(defaultWeights.averageTime),
            calls: String(defaultWeights.calls),
            repeatRate: String(defaultWeights.repeatRate),
        }));

    const [weightError, setWeightError] = useState("");

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const [ranking, alerts] = await Promise.all([
                    fetch('/api/admin/ranking', {
                        headers: getAdminAuthHeaders(),
                        credentials: 'include',
                    }).then(parseBackendResponse<{
                        items: Array<Record<string, unknown>>;
                    }>),
                    fetch('/api/admin/astrologers/alerts', {
                        headers: getAdminAuthHeaders(),
                        credentials: 'include',
                    }).then(parseBackendResponse<{ total: number }>),
                ]);
                if (cancelled) return;
                setProviders(ranking.items.map(toProvider));
                setFlaggedCount(alerts.total);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load rankings."
                    );
                }
            }
        };
        void load();
        return () => { cancelled = true; };
    }, []);

    const maxCalls = Math.max(
        0,
        ...providers.map((provider) => provider.calls)
    );
    const maxAverageMinutes = Math.max(
        0,
        ...providers.map((provider) => provider.avgMinutes)
    );

    // --------------------------------------
    // SORTING
    // --------------------------------------

    const rankedProviders = useMemo(() => {

        const sorted =
            activeView === "priority"
                ? providers.map((provider) => ({
                      ...provider,
                      priorityScore: calculatePriorityScore(
                          provider,
                          weights,
                          maxCalls,
                          maxAverageMinutes
                      ),
                  }))
                : [...providers];

        switch (activeView) {

            case "priority":
                sorted.sort(
                    (a, b) =>
                        b.priorityScore - a.priorityScore
                );
                break;

            case "rating":
                sorted.sort(
                    (a, b) =>
                        b.rating - a.rating ||
                        b.calls - a.calls
                );
                break;

            case "performance":
                sorted.sort(
                    (a, b) =>
                        b.performanceScore - a.performanceScore
                );
                break;
        }

        return sorted;

    }, [activeView, weights, providers, maxCalls, maxAverageMinutes]);


    const applyWeights = (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        const nextWeights = {
            rating: Number(weightDraft.rating),
            averageTime: Number(weightDraft.averageTime),
            calls: Number(weightDraft.calls),
            repeatRate: Number(weightDraft.repeatRate),
        };

        if (
            Object.values(weightDraft).some(
                (value) => value.trim() === ""
            ) ||
            Object.values(nextWeights).some(
                (value) =>
                    !Number.isFinite(value) ||
                    value < 0 ||
                    value > 100
            )
        ) {
            setWeightError(
                "Enter a value from 0 to 100 for every weight."
            );
            return;
        }

        const totalWeight =
            Object.values(nextWeights).reduce(
                (total, value) => total + value,
                0
            );

        if (totalWeight !== 100) {
            setWeightError(
                "Ranking weights must add up to 100%."
            );
            return;
        }

        setWeights(nextWeights);
        setWeightError("");
    };


    // --------------------------------------
    // DYNAMIC ALERT CALCULATIONS
    // --------------------------------------

    const lowRatingProviders = providers.filter(
        (provider) => provider.rating < 4.6
    );

    const lowRepeatProviders = providers.filter(
        (provider) => provider.repeatRate < 50
    );

    const alertFlags =
        lowRatingProviders.length + lowRepeatProviders.length;

    const affectedProviders = providers.filter(
        (provider) =>
            provider.rating < 4.6 ||
            provider.repeatRate < 50
    ).length;


    // --------------------------------------
    // VIEW DESCRIPTIONS
    // --------------------------------------

    const viewTitles: Record<RankingView, string> = {
        priority: "Priority rankings",
        rating: "Rating rankings",
        performance: "Performance rankings",
    };

    const viewDescriptions: Record<RankingView, string> = {
        priority: "Providers ordered by overall priority score.",
        rating: "Providers ordered by customer rating.",
        performance: "Providers ordered by performance index.",
    };

    const formulaDescriptions: Record<RankingView, string> = {
        priority:
            `Priority = Rating (${weights.rating}%) + Average time (${weights.averageTime}%) + Calls (${weights.calls}%) + Repeat (${weights.repeatRate}%).`,
        rating:
            "Providers are sorted by customer rating. Call volume breaks ties.",
        performance:
            "Providers are sorted by their performance index (0–100).",
    };


    // --------------------------------------
    // RENDER
    // --------------------------------------

    return (

        <div className="web-shell">

            <Sidebar
                liveCount={liveCount}
                flaggedCount={flaggedCount}
                activeTab="rankings"
                onNavigate={onNavigate}
            />

            <div className="web-workspace">

            <div className="rankingPage">

            {/* =================================
                HEADER
            ================================= */}

            <header className="rankingHeader">

                <div className="rankingHeaderInner">

                    {/* Top navigation */}
                    <div className="rankingHeaderTop">

                        <div className="rankingTitleGroup">

                            <div>
                                <h1>Rankings</h1>

                                <p className="pageSubtitle">
                                    Provider performance overview
                                </p>
                            </div>

                        </div>


                        <AdminProfileControl onLogout={onLogout} />

                    </div>


                </div>

            </header>


            

            <main className="rankingMain">

                {error && <p role="alert">{error}</p>}

                {/* Weight formula summary */}
                <section className="weightSummary">

                    <span
                        className="summaryIcon"
                        aria-hidden="true"
                    >
                        i
                    </span>

                    <div className="summaryContent">

                        <span className="summaryLabel">
                            RANKING METHOD
                        </span>

                        <p aria-live="polite">
                            {formulaDescriptions[activeView]}
                        </p>

                    </div>

                </section>

                {/* Ranking views */}
                <div
                    className="rankingTabs"
                    role="group"
                    aria-label="Ranking views"
                >

                    {rankingViews.map((view) => (

                        <button
                            key={view.id}
                            type="button"
                            className={`rankingTab ${
                                activeView === view.id
                                    ? "active"
                                    : ""
                            }`}
                            aria-pressed={
                                activeView === view.id
                            }

                            onClick={() =>
                                setActiveView(view.id)
                            }

                        >
                            {view.label}
                        </button>

                    ))}

                </div>


                {/* Main content layout */}
                <div className="rankingLayout">


                    {/* =================================
                        LEFT: RANKING LIST
                    ================================= */}

                    <section className="rankingResults">

                        <div className="sectionHeading">

                            <div>
                                <h2>
                                    {viewTitles[activeView]}
                                </h2>

                                <p>
                                    {viewDescriptions[activeView]}
                                </p>
                            </div>

                            <span className="providerCount">
                                {rankedProviders.length} providers
                            </span>

                        </div>


                        {/* Dynamic provider cards */}
                        <div className="rankingList">

                            {rankedProviders.map(
                                (provider, index) => (

                                    <RankingCard
                                        key={provider.id}
                                        provider={provider}
                                        rank={index + 1}
                                        activeView={activeView}
                                    />

                                )
                            )}

                        </div>

                    </section>

                    <aside className="rankingSidebar">

                        <section className="alertsPanel">

                            <div className="panelHeading">

                                <h2>Alerts</h2>

                                <span className="alertCount">
                                    {alertFlags} flags
                                </span>

                            </div>

                            <p className="alertSummary">
                                {affectedProviders} providers
                                currently require attention.
                            </p>

                            {lowRatingProviders.length > 0 && (

                                <div className="alertItem">

                                    <span className="alertIcon">
                                        !
                                    </span>

                                    <div>
                                        <strong>
                                            Ratings need attention
                                        </strong>

                                        <p>
                                            {lowRatingProviders.length}
                                            {" "}providers have a rating
                                            below 4.6.
                                        </p>
                                    </div>

                                </div>

                            )}

                            {lowRepeatProviders.length > 0 && (

                                <div className="alertItem">

                                    <span className="alertIcon">
                                        !
                                    </span>

                                    <div>
                                        <strong>
                                            Low repeat rate
                                        </strong>

                                        <p>
                                            {lowRepeatProviders.length}
                                            {" "}providers have a repeat
                                            rate below 50%.
                                        </p>
                                    </div>

                                </div>

                            )}

                            {alertFlags === 0 && (

                                <p className="noAlerts">
                                    No active alerts. All sample
                                    thresholds are satisfied.
                                </p>

                            )}

                        </section>

                        <section className="configPanel">

                            <div className="configIntroduction">

                                <span className="configEyebrow">
                                    RANKING SETTINGS
                                </span>

                                <h2>Scoring formula</h2>

                                <p>
                                    Understand how the priority
                                    score is weighted.
                                </p>

                            </div>

                            <button
                                type="button"
                                className="configureButton"
                                aria-expanded={showFormula}
                                onClick={() =>
                                    setShowFormula(
                                        (previous) => !previous
                                    )
                                }
                            >
                                {showFormula
                                    ? "Hide formula"
                                    : "Configure Ranking"
                                }

                                <span aria-hidden="true">
                                    {showFormula ? "−" : "+"}
                                </span>

                            </button>

                            {showFormula && (

                                <form
                                    className="formulaDetails"
                                    onSubmit={applyWeights}
                                >
                                    {weightFields.map(
                                        ({ key, label }) => (
                                            <label
                                                className="weightInputRow"
                                                key={key}
                                            >
                                                <span>{label}</span>

                                                <span className="weightInput">
                                                    <input
                                                        aria-label={`${label} weight`}
                                                        max="100"
                                                        min="0"
                                                        step="1"
                                                        type="number"
                                                        value={
                                                            weightDraft[
                                                                key
                                                            ]
                                                        }
                                                        onChange={(
                                                            event
                                                        ) => {
                                                            setWeightDraft(
                                                                (
                                                                    current
                                                                ) => ({
                                                                    ...current,
                                                                    [key]:
                                                                        event
                                                                            .target
                                                                            .value,
                                                                })
                                                            );
                                                            setWeightError(
                                                                ""
                                                            );
                                                        }}
                                                    />
                                                    <span>%</span>
                                                </span>
                                            </label>
                                        )
                                    )}

                                    {weightError && (
                                        <p
                                            className="weightError"
                                            role="alert"
                                        >
                                            {weightError}
                                        </p>
                                    )}

                                    <button
                                        className="applyWeightsButton"
                                        type="submit"
                                    >
                                        Apply weights
                                    </button>

                                    <p>
                                        Weights must add up to 100%.
                                        Applying them recalculates
                                        priority scores.
                                    </p>

                                </form>

                            )}

                        </section>

                    </aside>


                </div>

            </main>

            </div>

            </div>

        </div>
    );
}
