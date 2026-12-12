// Cada objeto tiene un identificador único, aunque se repita el nombre.
const clave = "incordia.inventario";
let objetos = [];
let siguienteId = 1;

const formulario = document.querySelector("#formulario");
const nombre = document.querySelector("#nombre");
const precio = document.querySelector("#precio");
const buscar = document.querySelector("#buscar");
const lista = document.querySelector("#lista");
const mensaje = document.querySelector("#mensaje");
const total = document.querySelector("#total");

const cargando = document.querySelector("#cargando");
const errorCarga = document.querySelector("#error");
const reintentar = document.querySelector("#reintentar");
const panel = document.querySelector("#panel");
const catalogo = document.querySelector("#catalogo");

function notificar(texto, esError = false) {
    // El mensaje en pantalla sigue disponible si el CDN falla.
    if (typeof Toastify !== "function") return;
    Toastify({
        text: texto,
        duration: 3500,
        close: true,
        escapeMarkup: true,
        style: { background: esError ? "#923e34" : "#176052" }
    }).showToast();
}

function validar(datos) {
    return Array.isArray(datos) && datos.every(item =>
        Number.isSafeInteger(item?.id) && typeof item.nombre === "string"
        && Number.isInteger(item.precio) && item.precio > 0
    );
}

// El catálogo siempre viene del JSON. El inventario puede haber cambiado.
async function cargarInventario() {
    cargando.hidden = false;
    errorCarga.hidden = true;
    reintentar.hidden = true;
    try {
        const respuesta = await fetch("./data.json");
        if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);

        const iniciales = await respuesta.json();
        if (!validar(iniciales)) throw new Error("Formato de catálogo inválido");

        catalogo.innerHTML = "";
        iniciales.forEach(({ nombre, precio }) => {
            const fila = document.createElement("li");
            fila.textContent = `${nombre} · ${precio} de oro`;
            catalogo.appendChild(fila);
        });

        let aviso = "Catálogo e inventario cargados correctamente.";
        try {
            // Si se borraron todos los objetos, conservamos el array vacío.
            objetos = JSON.parse(localStorage.getItem(clave)) ?? iniciales;
            if (!validar(objetos)) throw new Error("Inventario inválido");
        } catch {
            objetos = iniciales;
            aviso = "No se pudo leer el guardado. Se muestran los objetos iniciales.";
        }
        siguienteId = objetos.reduce((max, { id }) => Math.max(max, id), 0) + 1;
        renderizar();
        panel.hidden = false;
        mensaje.textContent = aviso;
        notificar(aviso);
    } catch (error) {
        const aviso = `No se pudo cargar data.json (${error.message}). Revisá el archivo y el servidor.`;
        errorCarga.textContent = aviso;
        errorCarga.hidden = false;
        reintentar.hidden = false;
        notificar(aviso, true);
    } finally {
        cargando.hidden = true;
    }
}

// Guardamos el array completo después de cada cambio.
function guardarYMostrar(aviso) {
    try {
        localStorage.setItem(clave, JSON.stringify(objetos));
        mensaje.textContent = aviso;
    } catch {
        mensaje.textContent = "Cambio visible solo en esta página. No se pudo guardar.";
    }
    renderizar();
}

function renderizar() {
    const texto = buscar.value.trim().toLowerCase();
    const visibles = objetos.filter(objeto => objeto.nombre.toLowerCase().includes(texto));
    lista.innerHTML = "";

    visibles.forEach(objeto => {
        const fila = document.createElement("li");
        fila.innerHTML = `
            <div>
                <h3></h3>
                <p>⛁ ${objeto.precio} de oro</p>
            </div>
            <button type="button">Eliminar</button>
        `;
        // El nombre ingresado se muestra como texto, incluso si contiene etiquetas.
        fila.querySelector("h3").textContent = objeto.nombre;
        const boton = fila.querySelector("button");
        boton.setAttribute("aria-label", "Eliminar " + objeto.nombre);
        boton.addEventListener("click", () => eliminar(objeto));
        lista.appendChild(fila);
    });

    if (visibles.length === 0) {
        lista.innerHTML = objetos.length === 0
            ? "<li>El inventario está vacío.</li>"
            : "<li>No hay coincidencias.</li>";
    }

    const suma = objetos.reduce((acumulado, objeto) => acumulado + objeto.precio, 0);
    total.textContent = `Valor total: ${suma} de oro`;
}

function eliminar({ id, nombre }) {
    const indice = objetos.findIndex(item => item.id === id);
    objetos.splice(indice, 1);
    guardarYMostrar(`Se eliminó ${nombre} del inventario.`);
}

// El evento submit funciona tanto al hacer clic como al presionar Enter.
formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    const nombreLimpio = nombre.value.trim();
    if (nombreLimpio === "") {
        mensaje.textContent = "Escribí un nombre que no sea solo espacios.";
        nombre.focus();
        return;
    }

    const nuevo = { id: siguienteId, nombre: nombreLimpio, precio: Number(precio.value) };
    objetos.push(nuevo);
    siguienteId++;
    formulario.reset();
    buscar.value = "";
    guardarYMostrar(`Se agregó ${nuevo.nombre} por ${nuevo.precio} de oro.`);
    nombre.focus();
});

buscar.addEventListener("input", renderizar);
buscar.addEventListener("keydown", evento => {
    if (evento.key === "Escape") {
        buscar.value = "";
        renderizar();
    }
});

reintentar.addEventListener("click", cargarInventario);
cargarInventario();
