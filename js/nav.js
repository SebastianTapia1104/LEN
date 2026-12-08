(function () {
  var boton = document.querySelector(".sitio-menu");
  var barra = document.querySelector(".sitio-bar");
  if (!boton || !barra) return;
  boton.addEventListener("click", function () {
    var abierto = barra.classList.toggle("is-open");
    boton.setAttribute("aria-expanded", abierto ? "true" : "false");
  });
  var ruta = location.pathname.replace(/\\/g, "/");
  document.querySelectorAll(".sitio-links a").forEach(function (enlace) {
    var href = enlace.getAttribute("href");
    if (!href || href.charAt(0) === "#") return;
    var destino = new URL(href, location.href).pathname.replace(/\\/g, "/");
    if (destino === ruta) enlace.setAttribute("aria-current", "page");
  });
})();
