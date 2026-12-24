# MetroPunk Task System — v0.7 candidate (not approved)

## Evidence
32 factorial runs on v0.6, 10 people, 7 days, 140/150 L and 110/150 thousand kcal, 6/18 hour windows. All survived; only 150 L / 150k kcal yielded 10 adequate people (H>=30,W>=25,F>=15; diagnostic only). Mean H: low thresholds/no quota 63.0924, low/quota 62.5072, high/no quota 73.632175, high/quota 69.6275. Adaptive cap produced identical outcomes to fixed cap. Need-based arbitration held constant; original equal policy also uses rotating order, so mortality mechanism is not isolated. No deaths to attribute. All runs completed assertions; CSV writer initially failed on empty death log, corrected without altering simulation. No new approvals.

## Proposed TypeScript contract
```ts
type TaskType = 'move' | 'inspect' | 'collect' | 'transport' | 'eat' | 'drink' | 'rest';
type Status = 'assigned' | 'moving' | 'working' | 'completed' | 'cancelled' | 'failed';
type Resource = 'water' | 'food';
interface Amount { resource: Resource; quantity: number } // ml or kcal
interface Task { id: string; type: TaskType; workerId: string; targetZoneId: string; status: Status; durationMin: number; elapsedMin: number; reserved: Amount[]; cargo: Amount[] }
interface Person { id: string; H: number; F: number; W: number; zoneId: string; taskId: string | null }
interface TaskSystem { assign(task: Task): boolean; cancel(id: string): void; tick(minutes: number): void }
```
One worker, one active task. Group commands expand into individual assignments. Validate alive, availability, route, resource and capacity before assignment. Reserve atomically; completion transfers or consumes exactly once. Movement consumes time; inspect returns information; collect moves stock to cargo; transport moves cargo to destination; eat/drink affect F/W via Human Core; rest occupies a slot and applies Human Core rest rules. Cancel releases unused reservations, retains actual location and elapsed effects; cargo handling on interruption remains unresolved. Death releases worker and slot; resource disposition must be explicit. Deterministic arbitration; need-based order candidate, not mandatory player automation. Keep physiology separate from task state and rendering.

## Experimental fixture, not production constants
Drink 250 ml/2 min; food 400 kcal/8 min; composite haul 24 effective min, capacity 2000 ml or kcal; rest 30 min, 3 slots; minute tick. Seven distinct tasks not individually validated; haul is composite. No fatigue or additional human parameters. No proof of optimality, route/cancellation behavior, timestep independence, or full environment integration. Test these before production. Do not adopt thresholds or scenario stocks as approved values.
