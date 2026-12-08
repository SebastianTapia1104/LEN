(function () {
  var formulario = document.getElementById("formulario");
  var configurar = document.getElementById("configurar");
  var prueba = document.getElementById("prueba");
  var resultado = document.getElementById("resultado");
  var aviso = document.getElementById("aviso");
  var sesion = null;
  var reloj = null;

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
      enunciado: item.enunciado,
      explicacion: item.explicacion,
      opciones: orden,
      elegida: null
    };
  }

  function mostrarPregunta() {
    var actual = sesion.preguntas[sesion.indice];
    document.getElementById("progreso").textContent = "Pregunta " + (sesion.indice + 1) + " de " + sesion.preguntas.length;
    document.getElementById("tema").textContent = actual.tema;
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
      if (actual.elegida === indice) input.checked = true;
      var texto = document.createElement("span");
      texto.textContent = opcion.texto;
      etiqueta.appendChild(input);
      etiqueta.appendChild(texto);
      caja.appendChild(etiqueta);
    });
    document.getElementById("siguiente").textContent = sesion.indice === sesion.preguntas.length - 1 ? "Terminar" : "Siguiente";
  }

  function formato(segundos) {
    var minutos = Math.floor(segundos / 60);
    var resto = segundos % 60;
    return minutos + ":" + (resto < 10 ? "0" : "") + resto;
  }

  function tick() {
    sesion.restante -= 1;
    document.getElementById("reloj").textContent = formato(Math.max(0, sesion.restante));
    if (sesion.restante <= 0) terminar();
  }

  function guardarActual() {
    var marcada = document.querySelector("input[name='respuesta']:checked");
    if (!sesion || !sesion.preguntas[sesion.indice]) return;
    if (marcada) sesion.preguntas[sesion.indice].elegida = Number(marcada.value);
  }

  function terminar() {
    if (!sesion || sesion.cerrada) return;
    sesion.cerrada = true;
    guardarActual();
    if (reloj) clearInterval(reloj);
    reloj = null;
    var buenas = 0;
    var falladas = [];
    sesion.preguntas.forEach(function (pregunta) {
      var elegida = pregunta.elegida === null ? null : pregunta.opciones[pregunta.elegida];
      var acierto = elegida && elegida.correcta;
      if (acierto) buenas += 1;
      else falladas.push(pregunta);
    });
    prueba.classList.add("oculto");
    resultado.classList.remove("oculto");
    document.getElementById("puntaje").textContent = buenas + " de " + sesion.preguntas.length;
    var motivo = sesion.restante === 0 && sesion.limite ? "Se acabó el tiempo. " : "";
    document.getElementById("detalle").textContent = motivo + "Las que fallaste o dejaste en blanco quedan abajo, con la explicación.";
    var revision = document.getElementById("revision");
    revision.innerHTML = "";
    if (!falladas.length) {
      var bien = document.createElement("p");
      bien.textContent = "No quedó ninguna incorrecta.";
      revision.appendChild(bien);
      return;
    }
    falladas.forEach(function (pregunta) {
      var bloque = document.createElement("article");
      bloque.className = "explicacion";
      var titulo = document.createElement("p");
      var tema = document.createElement("strong");
      tema.textContent = pregunta.tema + ". ";
      titulo.appendChild(tema);
      titulo.appendChild(document.createTextNode(pregunta.enunciado));
      var correcta = pregunta.opciones.filter(function (opcion) { return opcion.correcta; })[0];
      var linea = document.createElement("p");
      linea.textContent = "Respuesta: " + correcta.texto;
      var porque = document.createElement("p");
      porque.textContent = pregunta.explicacion;
      bloque.appendChild(titulo);
      bloque.appendChild(linea);
      bloque.appendChild(porque);
      revision.appendChild(bloque);
    });
  }

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    aviso.textContent = "Cargando el banco…";
    var asignatura = document.getElementById("asignatura").value;
    var pedidas = Number(document.getElementById("cantidad").value);
    var minutos = Number(document.getElementById("tiempo").value);
    fetch("datos/preguntas-" + asignatura + ".json")
      .then(function (respuesta) {
        if (!respuesta.ok) throw new Error("banco");
        return respuesta.json();
      })
      .then(function (banco) {
        var cantidad = pedidas === 0 ? banco.length : Math.min(pedidas, banco.length);
        aviso.textContent = cantidad < pedidas ? "El banco tiene " + banco.length + " preguntas; se usan todas." : "";
        sesion = {
          preguntas: mezclar(banco).slice(0, cantidad).map(prepararPregunta),
          indice: 0,
          limite: minutos > 0,
          restante: minutos * 60
        };
        configurar.classList.add("oculto");
        resultado.classList.add("oculto");
        prueba.classList.remove("oculto");
        document.getElementById("reloj").textContent = sesion.limite ? formato(sesion.restante) : "Sin tiempo";
        if (sesion.limite) reloj = setInterval(tick, 1000);
        mostrarPregunta();
      })
      .catch(function () {
        aviso.textContent = "No se pudo cargar el banco de esa asignatura.";
      });
  });

  document.getElementById("siguiente").addEventListener("click", function () {
    guardarActual();
    if (sesion.indice === sesion.preguntas.length - 1) terminar();
    else {
      sesion.indice += 1;
      mostrarPregunta();
    }
  });

  document.getElementById("otra").addEventListener("click", function () {
    resultado.classList.add("oculto");
    configurar.classList.remove("oculto");
    aviso.textContent = "";
  });
})();
