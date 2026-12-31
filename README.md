# Recreation Station

The team HQ for the Recreation Nation retreat: roadmap and calendar, areas of ownership,
garden planner, kitchen suppliers and SOPs, team directory and onboarding.

- **This week**: your tasks, overdue items, key dates, who's on site, the garden this month.
- **Roadmap**: phases from January prep to pack-down, tasks as a list or a calendar, filters by area and person.
- **Areas**: Operations, Host & guest experience, Garden, Kitchen, Education & programme, Site, Business. Each with a lead, team, responsibilities, tasks and docs.
- **Garden (Jardin Sauvage)**: a calendar of care for what is in the beds (sowing, watering, feeding, tending, picking) with jobs to tick off, frost and watering alerts, bed planner (ready-made or own bed layouts, planting by date in rows, staggered or by hand, companion plants, harvest forecasts and feeding dates, a growing zone setting, paths, trees and shade, with the hills around Le Sablas counted from the open Terrain Tiles height map), catalogue of wild and cultivated plants, named sets of plants with two suggested for Saint-Étienne-de-Serre (spring and second planting), a harvest year and harvest log that corrects the forecasts, a crop rotation plan, a seed list, upcoming harvests for the kitchen, a guide to recognising wild plants and mushrooms of the Ardèche with drawings and photos that share numbered features and lookalikes side by side, a map of finds to walk back to (Plan IGN, built in by `scripts/garden-map.py`), garden jobs.
- **Kitchen**: a menu by week built on the harvest forecast, recipes and drinks that scale to the guests and can be edited, picking and shopping lists, suppliers with order days and lead times, menus, SOPs and chef handover.
- **Team**: directory, on-site dates, personal onboarding checklists, invite-only access.
- **Docs**: all SOPs, menus, guides and notes.

Built with React + Vite, hosted on Vercel, with Supabase for sign-in and the database.
Access rules live in the database (`supabase/schema.sql`), so they hold whatever the app does.

**To set it up, follow [SETUP.md](SETUP.md).**
