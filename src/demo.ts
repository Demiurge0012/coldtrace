import type { Asset, ServiceEntry, WorkspaceData } from './types';

export const FACILITY_NAME = 'North Plant · Demo workspace';

export const ASSETS: Asset[] = [
  { id: 'rack-02', tag: 'RACK-02', name: 'Low-temperature rack', detail: 'Food production · R-448A', facility: FACILITY_NAME },
  { id: 'cpa-01', tag: 'CPA-01', name: 'Critical process air unit', detail: '41-ton DX · Process room', facility: FACILITY_NAME },
  { id: 'rtu-07', tag: 'RTU-07', name: 'Rooftop unit', detail: '25-ton packaged unit · Roof', facility: FACILITY_NAME },
  { id: 'blr-01', tag: 'BLR-01', name: 'Commercial boiler', detail: 'Hydronic heat · Mechanical room', facility: FACILITY_NAME },
];

export const DEMO_ENTRIES: ServiceEntry[] = [
  {
    id: 'demo-1', assetId: 'rack-02', technician: 'Demo technician', shift: 'Night',
    createdAt: '2026-12-26T04:42:00.000Z', reviewedAt: '2026-12-26T04:45:00.000Z',
    rawNote: 'Rack 02 went into low suction lockout at 02:10. Found suction transducer reading drifting against the digital manifold. Isolated power, replaced the transducer with the same model, restored and verified the reading. Watching the next compressor cycle before closing.',
    summary: 'Replaced a drifting suction transducer after a low-suction lockout; compressor-cycle verification remains open.', status: 'monitoring',
    symptoms: ['Low-suction lockout', 'Suction transducer reading drift'], actions: ['Compared transducer reading against a digital manifold', 'Replaced the transducer with the same model', 'Restored power and verified sensor reading'],
    readings: [], parts: ['Suction transducer · same model'], followUps: ['Verify two stable compressor cycles and trend suction pressure for the remainder of shift'],
    safety: ['Electrical isolation completed before replacement'], tags: ['low-suction', 'controls', 'compressor'], source: 'local',
  },
  {
    id: 'demo-2', assetId: 'cpa-01', technician: 'Demo technician', shift: 'Day',
    createdAt: '2026-12-25T18:20:00.000Z', reviewedAt: '2026-12-25T18:24:00.000Z',
    rawNote: 'Process room humidity trending above limit. CPA-01 hot gas reheat valve not responding to the BAS command. Command confirmed at controller but no 24VAC at valve actuator. Need controls vendor to check output wiring; unit remains in cooling and room temperature is stable.',
    summary: 'Hot-gas reheat valve is not responding to BAS command; temperature remains stable while controls wiring is investigated.', status: 'open',
    symptoms: ['Humidity above target', 'Reheat valve not responding'], actions: ['Confirmed BAS command at controller', 'Measured actuator supply and found no 24VAC'],
    readings: [{ label: 'Actuator supply', value: '0', unit: 'VAC' }], parts: [], followUps: ['Controls vendor to inspect output wiring and actuator supply', 'Trend room humidity every 30 minutes'],
    safety: ['Do not override humidity or pressure limits'], tags: ['controls', 'electrical', 'temperature'], source: 'local',
  },
  {
    id: 'demo-3', assetId: 'rtu-07', technician: 'Demo technician', shift: 'Day',
    createdAt: '2026-12-24T16:05:00.000Z', reviewedAt: '2026-12-24T16:08:00.000Z',
    rawNote: 'RTU-07 supply fan VFD alarmed CoF. Recorded parameters and checked incoming power. Installed same-model replacement drive, transferred parameters, ran fan through commanded speeds and verified airflow. Unit back in service.',
    summary: 'Replaced the supply-fan VFD, transferred saved parameters, and returned RTU-07 to service after airflow verification.', status: 'resolved',
    symptoms: ['Supply fan VFD CoF alarm'], actions: ['Recorded drive parameters', 'Checked incoming power', 'Installed same-model replacement and transferred parameters', 'Verified commanded speeds and airflow'],
    readings: [], parts: ['Supply-fan VFD · same model'], followUps: ['Review alarm history on next scheduled PM'], safety: ['Lockout/tagout completed before drive replacement'], tags: ['vfd', 'electrical'], source: 'local',
  },
  {
    id: 'demo-4', assetId: 'rack-02', technician: 'Demo technician', shift: 'Night',
    createdAt: '2026-12-19T06:12:00.000Z', reviewedAt: '2026-12-19T06:15:00.000Z',
    rawNote: 'Low suction alarm during defrost recovery. Defrost termination sensor was loose in its well. Resecured sensor and verified termination temperature. Completed two normal defrost cycles. No repeat alarm.',
    summary: 'Corrected a loose defrost termination sensor that caused a low-suction alarm during recovery.', status: 'resolved',
    symptoms: ['Low-suction alarm during defrost recovery'], actions: ['Resecured defrost termination sensor', 'Verified termination temperature through two defrost cycles'],
    readings: [], parts: [], followUps: ['Inspect sensor mounting during next PM'], safety: [], tags: ['low-suction', 'defrost'], source: 'local',
  },
  {
    id: 'demo-5', assetId: 'blr-01', technician: 'Demo technician', shift: 'Day',
    createdAt: '2026-12-18T14:30:00.000Z', reviewedAt: '2026-12-18T14:33:00.000Z',
    rawNote: 'Completed scheduled boiler PM. Cleaned and inspected accessible surfaces, checked burner operation and safeties, documented combustion readings, and returned unit to automatic operation. No deficiencies found.',
    summary: 'Completed scheduled boiler inspection and operational checks with no deficiencies found.', status: 'resolved',
    symptoms: [], actions: ['Cleaned and inspected accessible surfaces', 'Checked burner operation and safeties', 'Documented combustion readings', 'Returned unit to automatic operation'],
    readings: [], parts: [], followUps: [], safety: ['Verified safeties before returning to automatic operation'], tags: ['pm'], source: 'local',
  },
];

export const INITIAL_WORKSPACE: WorkspaceData = {
  version: 1,
  entries: DEMO_ENTRIES,
  technician: '',
};
