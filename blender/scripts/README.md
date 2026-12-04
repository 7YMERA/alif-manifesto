# Blender build scripts

These are the Python (bpy) scripts that built the `.blend` sources in `blender/` and exported the `.glb` models in `assets/models/`. `assets/models/CATALOG.md` describes each model.

| Folder | Builds |
|---|---|
| `stations_people_g3/` | `kl_station_grand`, `kl_station_old`, `kl_bike_ride_hub`, `kl_pedestrians`, `kl_bicycle_rider`, `kl_g3_before`, `kl_g3_after`, `kl_g3_park` |
| `bus_tod/` | `kl_bus_interchange`, `kl_tod_blocks` |

- `lib.py` holds the shared helpers in each folder.
- `render*.py` / `rend.py` with the `cfg_*.json` files make Cycles preview renders.
- `verify*.py` re-imports the exported `.glb` files to check them.

## Running

The scripts run headless with `pip install bpy==5.3.0` on Python 3.13. Use Cycles on CPU for previews (Eevee and Workbench need a GPU).

Several scripts and cfg files still contain absolute paths from the session that made them, such as `/home/user/alif-manifesto`, `/tmp/claude-0/blender-work*` and a scratchpad folder. Point `OUT`, the `sys.path.insert` line and the `blend` / `out` entries at your own checkout before running them.

Example:

```bash
cd blender/scripts/stations_people_g3 && python station_new.py
```
