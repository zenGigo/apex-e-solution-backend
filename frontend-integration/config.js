// APEX - E - SOLUTION — Frontend connection config
// -------------------------------------------------------
// HOW TO USE (after deploying the backend):
//  1. Deploy the backend (see backend/README.md) and copy the Workers URL
//     it prints, e.g. https://apexesolutionbackend.<your-subdomain>.workers.dev
//  2. Copy this file to the frontend as  ../website/config.js
//     (next to index.html) and paste the real URL below.
//  3. Add this line BEFORE the other <script> tags in index.html,
//     store.html and admin.html:
//        <script src="config.js"></script>
//  4. Add this line AFTER config.js (it is in backend/frontend-integration/):
//        <script src="js/api.js"></script>
//     api.js is a drop-in: when window.APEX_API_BASE is set, the site loads
//     products / news / services from the backend API instead of the local
//     data/*.json files, and the Admin Panel logs in against the backend
//     instead of the client-side demo password. If the API cannot be
//     reached, the site falls back to the local JSON files + localStorage,
//     exactly as it works today — so the site never goes blank.
//
// No email, domain or password is written here. The URL below is a
// PLACEHOLDER until the backend is deployed — replace it, do not invent one.
window.APEX_API_BASE = 'https://apexesolutionbackend.<your-subdomain>.workers.dev';
