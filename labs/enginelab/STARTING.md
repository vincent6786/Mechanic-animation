# Engine starting

After `npm ci`, run `node enginelab/tools/start.mjs` to build **dist/DA40-Starting.html**. The file contains all required model, code and font assets. Open it locally with WebGL 2 enabled.

The automatic camera follows the fuel divider, starter relay, pinion, crank and cylinders. Choose a fixed camera to compare phases. Select a numbered stage to pause there. The first power stroke happens in cylinder 2 in this illustration. Amber glows show successive burns. Runs show fuel and current. Drag the key or the pinion to operate them.

A link can open a stage or an example: add **#prime**, **#relay**, **#engage**, **#crank**, **#catch**, **#run**, **#cold**, **#warm**, **#flooded**, **#nospark** or **#nopower** to the address.

Compare Cold with Warm during priming. Compare Flooded, No spark and No power at Crank. In the flooded example an excessively rich charge fails to ignite. The simulation ends after a failed attempt and omits corrective actions.

This is a slowed conceptual model. The time scale, pressure indications and first firing event are illustrative. Use the applicable AFM and operator checklist for operation. References include Diamond DA 40-180 AFM 6.01.01-E section 4A.3.3, Diamond AMM chapter 80 and Lycoming 60297-36. Links are provided inside the guide.
