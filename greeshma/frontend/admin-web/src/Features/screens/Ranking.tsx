
import { useMemo, useState } from "react";
import type { NavTab } from "../../data/mockData";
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



const sampleProviders: Provider[] = [
    {
        id: 1,
        name: "Acharya Ravi",
        category: "Provider",
        priorityScore: 96,
        rating: 4.8,
        avgMinutes: 7.9,
        calls: 1420,
        repeatRate: 68,
        performanceScore: 93,
    },
    {
        id: 2,
        name: "Guru Sai",
        category: "Provider",
        priorityScore: 91,
        rating: 4.9,
        avgMinutes: 8.2,
        calls: 1210,
        repeatRate: 61,
        performanceScore: 91,
    },
    {
        id: 3,
        name: "Pt. Meena Devi",
        category: "Provider",
        priorityScore: 88,
        rating: 4.7,
        avgMinutes: 8.0,
        calls: 860,
        repeatRate: 64,
        performanceScore: 87,
    },
    {
        id: 4,
        name: "Ananya Rao",
        category: "Provider",
        priorityScore: 84,
        rating: 4.6,
        avgMinutes: 7.2,
        calls: 980,
        repeatRate: 72,
        performanceScore: 95,
    },
    {
        id: 5,
        name: "Vikram Sharma",
        category: "Provider",
        priorityScore: 81,
        rating: 4.5,
        avgMinutes: 9.1,
        calls: 930,
        repeatRate: 55,
        performanceScore: 78,
    },
    {
        id: 6,
        name: "Lakshmi Devi",
        category: "Provider",
        priorityScore: 78,
        rating: 4.8,
        avgMinutes: 8.5,
        calls: 640,
        repeatRate: 70,
        performanceScore: 86,
    },
    {
        id: 7,
        name: "Arjun Kumar",
        category: "Provider",
        priorityScore: 76,
        rating: 4.4,
        avgMinutes: 6.9,
        calls: 520,
        repeatRate: 48,
        performanceScore: 82,
    },
    {
        id: 8,
        name: "Sri Kiran",
        category: "Provider",
        priorityScore: 74,
        rating: 4.5,
        avgMinutes: 6.4,
        calls: 240,
        repeatRate: 42,
        performanceScore: 75,
    },
];


const rankingViews: {
    id: RankingView;
    label: string;
}[] = [
    { id: "priority", label: "Priority" },
    { id: "rating", label: "Rating" },
    { id: "performance", label: "Performance" },
];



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
}

export default function Ranking({ onNavigate }: RankingProps) {

    const [activeView, setActiveView] =
        useState<RankingView>("priority");

    const [showFormula, setShowFormula] =
        useState(false);

    // --------------------------------------
    // SORTING
    // --------------------------------------

    const rankedProviders = useMemo(() => {

        const sorted = [...sampleProviders];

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

    }, [activeView]);


    // --------------------------------------
    // DYNAMIC ALERT CALCULATIONS
    // --------------------------------------

    const lowRatingProviders = sampleProviders.filter(
        (provider) => provider.rating < 4.6
    );

    const lowRepeatProviders = sampleProviders.filter(
        (provider) => provider.repeatRate < 50
    );

    const alertFlags =
        lowRatingProviders.length + lowRepeatProviders.length;

    const affectedProviders = sampleProviders.filter(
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
            "Priority = Rating (40%) + Average time (20%) + Calls (20%) + Repeat (20%).",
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
                liveCount={0}
                flaggedCount={0}
                onOpenProfile={() => undefined}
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


                        <span className="liveChip">
                            <span className="liveDot" />
                            ADMIN
                        </span>

                    </div>


                </div>

            </header>


            

            <main className="rankingMain">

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

                                <div className="formulaDetails">

                                    <div>
                                        <span>Customer rating</span>
                                        <strong>40%</strong>
                                    </div>

                                    <div>
                                        <span>Average time</span>
                                        <strong>20%</strong>
                                    </div>

                                    <div>
                                        <span>Calls</span>
                                        <strong>20%</strong>
                                    </div>

                                    <div>
                                        <span>Repeat rate</span>
                                        <strong>20%</strong>
                                    </div>

                                    <p>
                                        Illustrative sample weights.
                                        Editing weights and recalculating
                                        scores are not implemented yet.
                                    </p>

                                </div>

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
