'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Save, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { updateRouteDetails } from '../../../actions';
import styles from './EditRoute.module.css';

interface RouteStop {
    id: string;
    location: string;
    instruction: string;
    vehicle: string;
    fare: string;
}

const VEHICLE_CHOICES = ['Keke', 'Keke Bus', 'Bus', 'Taxi', 'Bike', 'Walk'];

function parseInitialStops(routeData: any): RouteStop[] {
    if (Array.isArray(routeData.legs) && routeData.legs.length > 0) {
        return routeData.legs.map((leg: any, idx: number) => ({
            id: `leg-${idx}-${Date.now()}`,
            location: leg.location || '',
            instruction: leg.instruction || leg.description || '',
            vehicle: leg.vehicle || 'Keke',
            fare: leg.fare != null ? String(leg.fare) : leg.estimated_fare != null ? String(leg.estimated_fare) : '',
        }));
    }

    if (Array.isArray(routeData.stops_along_the_way) && routeData.stops_along_the_way.length > 0) {
        return routeData.stops_along_the_way.map((stop: any, idx: number) => ({
            id: `stop-${idx}-${Date.now()}`,
            location: typeof stop === 'string' ? stop : stop.location || '',
            instruction: typeof stop === 'string' ? '' : stop.instruction || stop.instructions || '',
            vehicle: typeof stop === 'string' ? 'Keke' : stop.vehicle || 'Keke',
            fare: typeof stop === 'string' ? '' : stop.fare != null ? String(stop.fare) : '',
        }));
    }

    if (typeof routeData.stops_along_the_way === 'string' && routeData.stops_along_the_way.trim()) {
        return routeData.stops_along_the_way
            .split(/→|->|,/)
            .map((s: string) => s.trim())
            .filter(Boolean)
            .map((loc: string, idx: number) => ({
                id: `str-${idx}-${Date.now()}`,
                location: loc,
                instruction: '',
                vehicle: 'Keke',
                fare: '',
            }));
    }

    return [{ id: 'stop-0', location: '', instruction: '', vehicle: 'Keke', fare: '' }];
}

export default function EditRouteClient({ routeData }: { routeData: any }) {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [name, setName] = useState(routeData.name || routeData.route_title || '');
    const [origin, setOrigin] = useState(routeData.origin || routeData.start_location || '');
    const [destination, setDestination] = useState(routeData.destination || '');
    const [status, setStatus] = useState(routeData.status || 'approved');

    const initialVehicles = String(routeData.vehicle_type_used || routeData.vehicle_type || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    const [selectedVehicles, setSelectedVehicles] = useState<string[]>(initialVehicles);

    const [fareMin, setFareMin] = useState(
        routeData.fare_min != null
            ? String(routeData.fare_min)
            : routeData.fare_price_range_min != null
              ? String(routeData.fare_price_range_min)
              : ''
    );
    const [fareMax, setFareMax] = useState(
        routeData.fare_max != null
            ? String(routeData.fare_max)
            : routeData.fare_price_range_max != null
              ? String(routeData.fare_price_range_max)
              : ''
    );
    const [durationMin, setDurationMin] = useState(
        routeData.duration_minutes != null
            ? String(routeData.duration_minutes)
            : routeData.estimated_travel_time_min != null
              ? String(routeData.estimated_travel_time_min)
              : ''
    );
    const [durationMax, setDurationMax] = useState(
        routeData.estimated_travel_time_max != null ? String(routeData.estimated_travel_time_max) : ''
    );

    const [difficulty, setDifficulty] = useState(routeData.difficulty_level || 'Moderate');
    const [roadCondition, setRoadCondition] = useState(routeData.road_condition || 'Good');
    const [description, setDescription] = useState(routeData.description || '');
    const [detailedDirections, setDetailedDirections] = useState(routeData.detailed_directions || '');
    const [tipsAndWarnings, setTipsAndWarnings] = useState(routeData.tips_and_warnings || '');
    const [stops, setStops] = useState<RouteStop[]>(() => parseInitialStops(routeData));

    const toggleVehicle = (v: string) => {
        setSelectedVehicles((prev) =>
            prev.some((x) => x.toLowerCase() === v.toLowerCase())
                ? prev.filter((x) => x.toLowerCase() !== v.toLowerCase())
                : [...prev, v]
        );
    };

    const addStop = () => {
        setStops((prev) => [...prev, { id: `stop-${Date.now()}`, location: '', instruction: '', vehicle: 'Keke', fare: '' }]);
    };

    const removeStop = (id: string) => {
        if (stops.length > 1) {
            setStops((prev) => prev.filter((s) => s.id !== id));
        }
    };

    const updateStop = (id: string, field: keyof RouteStop, value: string) => {
        setStops((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!origin.trim() || !destination.trim()) {
            toast.error('Origin and destination are required.');
            return;
        }

        setIsSubmitting(true);
        const formData = new FormData();
        formData.append('routeId', routeData.id);
        formData.append('name', name.trim() || `${origin.trim()} to ${destination.trim()}`);
        formData.append('origin', origin.trim());
        formData.append('start_location', origin.trim());
        formData.append('destination', destination.trim());
        formData.append('status', status);
        formData.append('vehicle_type_used', selectedVehicles.join(', '));
        formData.append('fare_min', fareMin);
        formData.append('fare_max', fareMax || fareMin);
        formData.append('duration_minutes', durationMin);
        formData.append('estimated_travel_time_max', durationMax || durationMin);
        formData.append('difficulty_level', difficulty);
        formData.append('road_condition', roadCondition);
        formData.append('description', description);
        formData.append('detailed_directions', detailedDirections);
        formData.append('tips_and_warnings', tipsAndWarnings);

        const formattedStops = stops
            .filter((s) => s.location.trim() || s.instruction.trim())
            .map((s) => ({
                location: s.location.trim(),
                instruction: s.instruction.trim(),
                vehicle: s.vehicle,
                fare: s.fare ? Number(s.fare) : 0,
            }));
        formData.append('stopsJSON', JSON.stringify(formattedStops));

        const result = await updateRouteDetails(formData);
        setIsSubmitting(false);

        if (result.success) {
            toast.success('Route saved successfully.');
            router.push('/admin/routes');
            router.refresh();
        } else {
            toast.error(result.error || 'Failed to save route changes.');
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.topBar}>
                <Link href="/admin/routes" className={styles.backLink}>
                    <ChevronLeft size={16} aria-hidden="true" />
                    <span>Back to Routes</span>
                </Link>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }} className="tabular-nums">
                    ID: {String(routeData.id).slice(0, 8)}
                </span>
            </div>

            <div className={styles.header}>
                <h1 className={styles.title}>Edit Route</h1>
                <p className={styles.subtitle}>
                    Update route title, path, fares, transport modes, stops, and approval status.
                </p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
                {/* 1. Core Identity & Status */}
                <section className={styles.sectionCard}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Route Identity &amp; Status</h2>
                    </div>

                    <div className={styles.grid2}>
                        <div className={styles.field}>
                            <label htmlFor="edit-route-name" className={styles.label}>Route Title</label>
                            <input
                                id="edit-route-name"
                                type="text"
                                className={styles.input}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Mile 1 Market to Garrison"
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="edit-route-status" className={styles.label}>Approval Status</label>
                            <select
                                id="edit-route-status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                            >
                                <option value="approved">Approved (Live)</option>
                                <option value="pending">Pending Review</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>
                    </div>

                    <div className={styles.grid2}>
                        <div className={styles.field}>
                            <label htmlFor="edit-route-origin" className={styles.label}>Starting Point (Origin)</label>
                            <input
                                id="edit-route-origin"
                                type="text"
                                required
                                className={styles.input}
                                value={origin}
                                onChange={(e) => setOrigin(e.target.value)}
                                placeholder="e.g. Mile 1 Market"
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="edit-route-dest" className={styles.label}>Destination</label>
                            <input
                                id="edit-route-dest"
                                type="text"
                                required
                                className={styles.input}
                                value={destination}
                                onChange={(e) => setDestination(e.target.value)}
                                placeholder="e.g. Garrison Junction"
                            />
                        </div>
                    </div>
                </section>

                {/* 2. Fares, Duration & Transport */}
                <section className={styles.sectionCard}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Fares, Duration &amp; Transport</h2>
                    </div>

                    <div className={styles.field}>
                        <span className={styles.label}>Vehicle Types</span>
                        <div className={styles.vehicleChips}>
                            {VEHICLE_CHOICES.map((v) => {
                                const active = selectedVehicles.some((x) => x.toLowerCase() === v.toLowerCase());
                                return (
                                    <button
                                        key={v}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => toggleVehicle(v)}
                                        className={`${styles.vehicleChip} ${active ? styles.vehicleChipActive : ''}`}
                                    >
                                        {v}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className={styles.grid2}>
                        <div className={styles.field}>
                            <label htmlFor="edit-fare-min" className={styles.label}>Min Fare (NGN)</label>
                            <input
                                id="edit-fare-min"
                                type="number"
                                min={0}
                                className={`${styles.input} tabular-nums`}
                                value={fareMin}
                                onChange={(e) => setFareMin(e.target.value)}
                                placeholder="200"
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="edit-fare-max" className={styles.label}>Max Fare (NGN)</label>
                            <input
                                id="edit-fare-max"
                                type="number"
                                min={0}
                                className={`${styles.input} tabular-nums`}
                                value={fareMax}
                                onChange={(e) => setFareMax(e.target.value)}
                                placeholder="350"
                            />
                        </div>
                    </div>

                    <div className={styles.grid3}>
                        <div className={styles.field}>
                            <label htmlFor="edit-dur-min" className={styles.label}>Min Duration (mins)</label>
                            <input
                                id="edit-dur-min"
                                type="number"
                                min={0}
                                className={`${styles.input} tabular-nums`}
                                value={durationMin}
                                onChange={(e) => setDurationMin(e.target.value)}
                                placeholder="15"
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="edit-dur-max" className={styles.label}>Max Duration (mins)</label>
                            <input
                                id="edit-dur-max"
                                type="number"
                                min={0}
                                className={`${styles.input} tabular-nums`}
                                value={durationMax}
                                onChange={(e) => setDurationMax(e.target.value)}
                                placeholder="30"
                            />
                        </div>
                        <div className={styles.field}>
                            <label htmlFor="edit-difficulty" className={styles.label}>Difficulty</label>
                            <select
                                id="edit-difficulty"
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                            >
                                <option value="Easy">Easy</option>
                                <option value="Moderate">Moderate</option>
                                <option value="Challenging">Challenging</option>
                            </select>
                        </div>
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="edit-road-condition" className={styles.label}>Road Condition</label>
                        <select
                            id="edit-road-condition"
                            value={roadCondition}
                            onChange={(e) => setRoadCondition(e.target.value)}
                        >
                            <option value="Good">Good</option>
                            <option value="Clear">Clear</option>
                            <option value="Fair">Fair</option>
                            <option value="Slow">Slow Traffic</option>
                            <option value="Potholes">Potholes</option>
                            <option value="Flooded">Flooded</option>
                            <option value="Under Construction">Under Construction</option>
                        </select>
                    </div>
                </section>

                {/* 3. Stops & Legs Builder */}
                <section className={styles.sectionCard}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Stops &amp; Transit Legs ({stops.length})</h2>
                    </div>

                    <div className={styles.stopsList}>
                        {stops.map((stop, idx) => (
                            <div key={stop.id} className={styles.stopCard}>
                                <div className={styles.stopTop}>
                                    <span className={styles.stopIndex}>Stop #{idx + 1}</span>
                                    {stops.length > 1 && (
                                        <button
                                            type="button"
                                            className={styles.removeBtn}
                                            onClick={() => removeStop(stop.id)}
                                        >
                                            <Trash2 size={13} aria-hidden="true" /> Remove
                                        </button>
                                    )}
                                </div>
                                <div className={styles.grid3}>
                                    <div className={styles.field}>
                                        <label className={styles.label}>Landmark / Junction</label>
                                        <input
                                            type="text"
                                            className={styles.input}
                                            value={stop.location}
                                            onChange={(e) => updateStop(stop.id, 'location', e.target.value)}
                                            placeholder="e.g. Waterlines Junction"
                                        />
                                    </div>
                                    <div className={styles.field}>
                                        <label className={styles.label}>Vehicle</label>
                                        <select
                                            value={stop.vehicle}
                                            onChange={(e) => updateStop(stop.id, 'vehicle', e.target.value)}
                                        >
                                            {VEHICLE_CHOICES.map((v) => (
                                                <option key={v} value={v}>{v}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className={styles.field}>
                                        <label className={styles.label}>Leg Fare (NGN)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            className={`${styles.input} tabular-nums`}
                                            value={stop.fare}
                                            onChange={(e) => updateStop(stop.id, 'fare', e.target.value)}
                                            placeholder="150"
                                        />
                                    </div>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>Step Instruction</label>
                                    <input
                                        type="text"
                                        className={styles.input}
                                        value={stop.instruction}
                                        onChange={(e) => updateStop(stop.id, 'instruction', e.target.value)}
                                        placeholder="e.g. Drop at the flyover and board a Keke heading to Garrison"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    <button type="button" className={styles.addStopBtn} onClick={addStop}>
                        <Plus size={15} aria-hidden="true" /> Add Stop / Leg
                    </button>
                </section>

                {/* 4. Directions, Summary & Tips */}
                <section className={styles.sectionCard}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Directions &amp; Commuter Tips</h2>
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="edit-directions" className={styles.label}>Detailed Directions</label>
                        <textarea
                            id="edit-directions"
                            className={styles.textarea}
                            value={detailedDirections}
                            onChange={(e) => setDetailedDirections(e.target.value)}
                            placeholder="Step-by-step route guidance for commuters..."
                        />
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="edit-tips" className={styles.label}>Tips &amp; Warnings</label>
                        <textarea
                            id="edit-tips"
                            className={styles.textarea}
                            value={tipsAndWarnings}
                            onChange={(e) => setTipsAndWarnings(e.target.value)}
                            placeholder="Peak hour warnings, fare negotiation tips, or road hazards..."
                        />
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="edit-description" className={styles.label}>Notes / Summary</label>
                        <textarea
                            id="edit-description"
                            className={styles.textarea}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Optional short overview of this route..."
                        />
                    </div>
                </section>

                {/* Action Bar */}
                <div className={styles.actionBar}>
                    <Link href="/admin/routes" className={styles.cancelBtn}>
                        Cancel
                    </Link>
                    <button type="submit" disabled={isSubmitting} className={styles.saveBtn}>
                        <Save size={16} aria-hidden="true" />
                        <span>{isSubmitting ? 'Saving Changes...' : 'Save Route Changes'}</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
