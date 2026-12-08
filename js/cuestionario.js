(function () {
  var formulario = document.getElementById("formulario");
  var configurar = document.getElementById("configurar");
  var prueba = document.getElementById("prueba");
  var resultado = document.getElementById("resultado");
  var aviso = document.getElementById("aviso");
  var sinTiempo = document.getElementById("sin-tiempo");
  var campoTiempo = document.getElementById("tiempo");
  var sesion = null;
  var reloj = null;

  function aplicarSinTiempo() {
    if (sinTiempo.checked) {
      campoTiempo.value = "";
      campoTiempo.disabled = true;
    } else {
      campoTiempo.disabled = false;
    }
  }

  sinTiempo.addEventListener("change", aplicarSinTiempo);
  aplicarSinTiempo();

  function mezclar(lista) {
    var copia = lista.slice();
    for (var i = copia.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copia[i];
      copia[i] = copia[j];
      copia[j] = tmp;
    }
    return copia;
  }

  function prepararPregunta(item) {
    var orden = mezclar(item.opciones.map(function (texto, indice) {
      return { texto: texto, correcta: indice === item.correcta };
    }));
    return {
      id: item.id,
      tema: item.tema,
      dificultad: item.dificultad,
      enunciado: item.enunciado,
      explicacion: item.explicacion,
      opciones: orden,
      elegida: null,
      revelada: false
    };
  }

  function limpiarComentario() {
    var caja = document.getElementById("comentario");
    caja.className = "veredicto oculto";
    caja.textContent = "";
  }

  function mostrarPregunta() {
    var actual = sesion.preguntas[sesion.indice];
    document.getElementById("progreso").textContent = "Pregunta " + (sesion.indice + 1) + " de " + sesion.preguntas.length;
    var nombres = { facil: "Fácil", medio: "Medio", dificil: "Difícil" };
    document.getElementById("tema").textContent = actual.tema + (nombres[actual.dificultad] ? " · " + nombres[actual.dificultad] : "");
    document.getElementById("enunciado").textContent = actual.enunciado;
    var caja = document.getElementById("opciones");
    caja.innerHTML = "";
    actual.opciones.forEach(function (opcion, indice) {
      var etiqueta = document.createElement("label");
      etiqueta.className = "opcion";
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "respuesta";
      input.value = String(indice);
      var texto = document.createElement("span");
      texto.textContent = opcion.texto;
      etiqueta.appendChild(input);
      etiqueta.appendChild(texto);
      caja.appendChild(etiqueta);
    });
    limpiarComentario();
    document.getElementById("siguiente").textContent = "Responder";
    document.getElementById("omitir").classList.remove("oculto");
  }

  function formato(segundos) {
    var minutos = Math.floor(segundos / 60);
    var resto = segundos % 60;
    return minutos + ":" + (resto < 10 ? "0" : "") + resto;
  }

  function tick() {
    if (!sesion || !sesion.limite || sesion.cerrada) return;
    sesion.restante -= 1;
    document.getElementById("reloj").textContent = formato(Math.max(0, sesion.restante));
    if (sesion.restante <= 0) {
      if (reloj) clearInterval(reloj);
      reloj = null;
      sesion.tiempoAgotado = true;
      var actual = sesion.preguntas[sesion.indice];
      if (!actual.revelada) revelar();
      else document.getElementById("siguiente").textContent = "Ver resultado";
    }
  }

  function revelar() {
    var actual = sesion.preguntas[sesion.indice];
    if (actual.revelada) return;
    var marcada = document.querySelector("input[name='respuesta']:checked");
    actual.elegida = marcada ? Number(marcada.value) : null;
    actual.revelada = true;
    var acierto = actual.elegida !== null && actual.opciones[actual.elegida].correcta;
    var estado = actual.elegida === null ? "omitida" : (acierto ? "buena" : "mala");
    document.querySelectorAll("#opciones .opcion").forEach(function (etiqueta, indice) {
      var input = etiqueta.querySelector("input");
      input.disabled = true;
      if (actual.opciones[indice].correcta) etiqueta.classList.add("buena");
      else if (indice === actual.elegida) etiqueta.classList.add("mala");
    });
    var caja = document.getElementById("comentario");
    caja.className = "veredicto " + estado;
    caja.textContent = "";
    var titulo = document.createElement("p");
    var fuerte = document.createElement("strong");
    fuerte.textContent = estado === "buena" ? "Correcta." : (estado === "mala" ? "Incorrecta." : "Omitida.");
    titulo.appendChild(fuerte);
    var respuesta = document.createElement("p");
    var correcta = actual.opciones.filter(function (opcion) { return opcion.correcta; })[0];
    respuesta.textContent = "Respuesta: " + correcta.texto;
    var porque = document.createElement("p");
    porque.textContent = actual.explicacion;
    caja.appendChild(titulo);
    caja.appendChild(respuesta);
    caja.appendChild(porque);
    document.getElementById("omitir").classList.add("oculto");
    var ultima = sesion.tiempoAgotado || sesion.indice === sesion.preguntas.length - 1;
    document.getElementById("siguiente").textContent = ultima ? "Ver resultado" : "Siguiente";
    caja.scrollIntoView({ block: "nearest" });
  }

  function terminar() {
    if (!sesion || sesion.cerrada) return;
    sesion.cerrada = true;
    if (reloj) clearInterval(reloj);
    reloj = null;
    var buenas = 0;
    sesion.preguntas.forEach(function (pregunta) {
      var elegida = pregunta.elegida === null ? null : pregunta.opciones[pregunta.elegida];
      if (elegida && elegida.correcta) buenas += 1;
    });
    prueba.classList.add("oculto");
    resultado.classList.remove("oculto");
    document.getElementById("puntaje").textContent = buenas + " de " + sesion.preguntas.length;
    document.getElementById("detalle").textContent = sesion.tiempoAgotado ? "Se acabó el tiempo." : "";
    document.getElementById("revision").textContent = "";
  }

  function leerCupos() {
    var cupos = {};
    var ids = ["facil", "medio", "dificil"];
    for (var i = 0; i < ids.length; i++) {
      var campo = document.getElementById(ids[i]);
      if (campo.value.trim() === "") return null;
      var numero = Math.floor(Number(campo.value));
      if (!isFinite(numero) || numero < 0 || numero > 80 || String(numero) !== String(Math.floor(Number(campo.value)))) return null;
      cupos[ids[i]] = numero;
    }
    return cupos;
  }

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var cupos = leerCupos();
    if (!cupos) {
      aviso.textContent = "Escribe cuántas fáciles, medias y difíciles quieres, entre 0 y 80.";
      return;
    }
    if (cupos.facil + cupos.medio + cupos.dificil < 1) {
      aviso.textContent = "Pide al menos una pregunta.";
      return;
    }
    var minutos = 0;
    if (sinTiempo.checked) {
      campoTiempo.value = "";
      campoTiempo.disabled = true;
    } else {
      minutos = Math.floor(Number(campoTiempo.value));
      if (!minutos || minutos < 1) {
        aviso.textContent = "Escribe los minutos o marca Sin tiempo.";
        return;
      }
    }
    aviso.textContent = "Cargando el banco…";
    var asignatura = document.getElementById("asignatura").value;
    fetch("datos/preguntas-" + asignatura + ".json")
      .then(function (respuesta) {
        if (!respuesta.ok) throw new Error("banco");
        return respuesta.json();
      })
      .then(function (banco) {
        var elegidas = [];
        var faltas = [];
        [
          ["facil", "fáciles", cupos.facil],
          ["medio", "medias", cupos.medio],
          ["dificil", "difíciles", cupos.dificil]
        ].forEach(function (pedido) {
          var grupo = banco.filter(function (item) { return item.dificultad === pedido[0]; });
          var tomadas = mezclar(grupo).slice(0, pedido[2]);
          if (tomadas.length < pedido[2]) faltas.push(tomadas.length + " " + pedido[1]);
          elegidas = elegidas.concat(tomadas);
        });
        if (!elegidas.length) {
          aviso.textContent = "Ese banco no tiene preguntas de la dificultad pedida.";
          return;
        }
        aviso.textContent = faltas.length ? "No alcanzaron todas: se usan " + faltas.join(", ") + "." : "";
        if (reloj) clearInterval(reloj);
        sesion = {
          preguntas: mezclar(elegidas).map(prepararPregunta),
          indice: 0,
          limite: !sinTiempo.checked && minutos > 0,
          restante: minutos * 60,
          tiempoAgotado: false,
          cerrada: false
        };
        configurar.classList.add("oculto");
        resultado.classList.add("oculto");
        prueba.classList.remove("oculto");
        document.getElementById("reloj").textContent = sesion.limite ? formato(sesion.restante) : "Sin tiempo";
        reloj = sesion.limite ? setInterval(tick, 1000) : null;
        mostrarPregunta();
      })
      .catch(function () {
        aviso.textContent = "No se pudo cargar el banco de esa asignatura.";
      });
  });

  document.getElementById("siguiente").addEventListener("click", function () {
    if (!sesion || sesion.cerrada) return;
    var actual = sesion.preguntas[sesion.indice];
    if (!actual.revelada) {
      var marcada = document.querySelector("input[name='respuesta']:checked");
      if (!marcada) {
        var avisoLocal = document.getElementById("comentario");
        avisoLocal.className = "veredicto mala";
        avisoLocal.textContent = "Elige una alternativa o pulsa Omitir.";
        return;
      }
      revelar();
      return;
    }
    if (sesion.tiempoAgotado || sesion.indice === sesion.preguntas.length - 1) terminar();
    else {
      sesion.indice += 1;
      mostrarPregunta();
    }
  });

  document.getElementById("omitir").addEventListener("click", function () {
    if (!sesion || sesion.cerrada) return;
    var actual = sesion.preguntas[sesion.indice];
    if (actual.revelada) return;
    document.querySelectorAll("input[name='respuesta']").forEach(function (input) {
      input.checked = false;
    });
    revelar();
  });

  document.getElementById("otra").addEventListener("click", function () {
    resultado.classList.add("oculto");
    configurar.classList.remove("oculto");
    aviso.textContent = "";
  });
})();
