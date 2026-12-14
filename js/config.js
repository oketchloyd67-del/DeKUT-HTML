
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
