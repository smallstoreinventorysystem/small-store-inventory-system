Small Store Inventory System (#12)

Web/PWA files: index.html, style.css, app.js, manifest.json, service-worker.js, icons, supabase-config.js, and supabase_schema.sql.

Setup for shared saved inventory (no login):
1. Create a Supabase project.
2. Run all of supabase_schema.sql from Dashboard > SQL Editor.
3. Copy Project URL and Publishable key to supabase-config.js.
4. Upload all web files to the root of the GitHub Pages repository.

The web app seeds 35 starter items on first setup. It shows 10 inventory products per page with Previous/Next arrows. Added products and quantity updates are saved to Supabase; open or refresh the site from another browser/device to load the saved list. Internet is required for database access. Because no login is used, anyone with the public app link can add, change, or delete the shared inventory. Do not use a Secret/service_role key in supabase-config.js.

The Python source small_store_inventory_system.py is a separate command-line version and saves its data locally as JSON.
