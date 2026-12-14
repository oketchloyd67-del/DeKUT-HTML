/**
 * FitLife API location
 *
 * The Express backend can be hosted separately from the static pages
 * (for example Render for the API and Vercel for the HTML/CSS/JS).
 * Pages served by the backend itself use the same-origin /api path;
 * any other host goes straight to the deployed backend.
 */
(function () {
  "use strict";

  var BACKEND_ORIGIN = "https://fit-life-gym-dib1.onrender.com";
  var host = window.location.hostname;

  var servedByBackend =
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    /\.onrender\.com$/i.test(host);

  window.FITLIFE_API_BASE = servedByBackend ? "/api" : BACKEND_ORIGIN + "/api";
})();
