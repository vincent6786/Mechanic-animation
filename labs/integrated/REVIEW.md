# DA40-180 motion and airflow review

This review covers the 20 catalog entries and the integrated simulator. It focuses on what drives each animation and whether air, fuel or exhaust crosses a closed valve. Checks on individual topics do not validate the full aircraft, all procedures or every possible failure combination.

## What to try

1. Open **Engine → Induction → Runners**. Compare the intake pulses in firing order 1–3–2–4 with the selected cylinder. In the integrated simulator, block the filter and introduce alternate air. If the ground engine has already stopped, it needs a drive source to turn again.
2. Choose **Labs → Induction & alternate air** or **Labs → Fuel & injection**. Choose **Next stroke** to pause in each phase. The nozzle discharges into the intake port upstream of the valve. During compression both poppets are seated, even when fuel continues to arrive at the port. Blue and green indicate incoming air and mixture, violet indicates compression, orange indicates burning gas and gray indicates burned exhaust. These are teaching colors.
3. In the integrated cylinder view compare mixture cutoff, ignition off, a blocked injector and a failed temperature indication. Follow the current charge separately from the next one. A piston can move while the starter, windmilling or inertia drives the shaft. At rest there is no intake stroke.
4. In **Labs → MT propeller** choose **Explode** to separate the spinner and supports. Select **Hub** to see the sectioned assembly. In the governor study, compare above, at and below selected speed. Oil entering the hub moves the piston, the blocks act on offset pins and blade pitch increases. The spring and centrifugal twisting moment favor fine pitch as oil drains. The shaft is held still in section views.
5. Select **Stop shaft** in Oil. The pump stops, but an independently imposed airstream can pass through the cooler. In Electrical compare a failed alternator with external power applied in the depleted-battery example. The former can have a rotating pulley and zero output. The ground-power example holds the shaft still even after the cable is disconnected.

## Findings by catalog entry

| Lab | Scope and result |
| --- | --- |
| IO-360-M1A Engine | Checked the reference crank and valve timing. Uses the shared gas shader. All 721 mechanical samples passed. |
| Engine Starting | Inspected the packaged no-power and no-spark paths. The latter allows cranking without combustion. No change here. |
| Induction & Alternate Air | Replaced fixed port tracers, retained cylinder state, and placed each piston and rod on its own crank throw. Checked valve flow, filter obstruction and runner order. |
| Fuel & Injection | Added moving valve flow and stroke stepping. A closed valve separates a continuing port spray from the trapped charge. The independent electric pump has its own rotation clock. |
| Dual Magnetos | Checked the source for the OFF coast-down and stopped latch. Starter drive remains a separate source. |
| Oil System | Corrected the same axial placement error as Induction. Added a drive switch and stopped-state checks for pressure flows, relief and heat-transfer display. |
| Engine Cooling & Exhaust | Inspected the thermal lesson. Its power range starts at 20%. Turn crankshaft is an inspection control. The displayed airflow can continue with that control off. This lab does not model shutdown. |
| Starter & Combustion | Inspected starter fault sampling and the dedicated combustion model for misfire, detonation and preignition. It has independent timing. |
| Constant-Speed Propeller | Rebuilt the rotor, pitch mechanism and spinner. Checked 481 motion samples and 20 manual settings. Pausing the demonstration holds shaft and oil animation. |
| Propeller Governor | Shares the rotor. Checked 481 motion samples, 20 manual settings and 12 response cases. Removed an unsupported numerical pass band from the run-up exercise. |
| Electrical System | Fixed a rotating engine pulley in the depleted-battery external-power example. Checked 28 switch combinations, six presets and 769 samples per animation track. |
| G1000 Simulator | Refreshed embedded Electrical, Oil and Propeller Study viewers. The standalone cockpit and component viewers have independent controls. |
| G1000 Architecture | Inspected the packaged indication and source display. Its RPM readout is a scenario input, separate from the integrated shaft. |
| Pitot-Static System | Inspected the packaged pressure and blockage displays. Air data is independent of induction airflow. |
| DA40-180 Airframe | Installed the shared rotor on the existing crank hub. Verified the aircraft rig and opened the assembled aircraft. The independent aircraft viewer uses a simplified lever-to-pitch illustration. |
| Flight Controls | Inspected the packaged linkages. Bellcranks and tail cranks are flight-control parts, independent of engine rotation. |
| Brake System | Checked the pedal, parking valve and wheel logic in source. Rolling and brake pressure have independent inputs. |
| Cabin Heat, Ventilation & CO | Inspected the thermal lesson. Duct flow, heater admission and leakage are separate inputs. It assumes an available exhaust heat source. |
| Aerodynamics Lab | Inspected the packaged pitch-rate and propeller RPM experiment. It isolates a gyroscopic effect with prescribed rotation. |
| Instrument & Navigation Lab | Reviewed the independent instrument scenarios for shaft or intake dependencies. No shared piston or gas animation was found. |

## Reference boundaries

- Diamond DA 40 AMM 6.02.01 Rev. 7, 71-60-00 and 73-00-00 cover the induction path, alternate-air source, metering, distributor and port nozzles. Sections 61-10 and 61-20 cover a related 180-17 installation. Its blade dimensions are not used for the 59b.
- The school's training manual §1.3 [UNVERIFIED — check pp. 8–9] gives the MTV-12-B/183-59b designation, 1.83 m diameter and 11°–30° pitch at 75% radius. It also gives the run-up example [UNVERIFIED — check p. 167]. The model counts illustrated cycles without judging operational limits.
- [MT-Propeller E-124](https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-124.pdf#page=102) §§4.1–4.5 and the MTV-12-B section inform hub construction and linkage. [MT E-1048](https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-1048.pdf#page=19) describes the governor.
- Valve overlap, residual line pressure, fuel pooling, blade profiles, hidden dimensions, oil response, elapsed time, temperatures and failure transients are simplified. The integrated simulator models shared power and control state within one tab. The component labs opened separately are independent demonstrations.
- This is a study aid. Verify the actual installation, operating procedures and acceptance limits against the specific aircraft's approved AFM, supplements and current school checklist.
