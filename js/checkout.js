const formularioCheckout =
  document.getElementById("formularioCheckout");

const resumenProductos =
  document.getElementById("resumenProductos");

const totalCheckout =
  document.getElementById("totalCheckout");

const contenedorDireccion =
  document.getElementById("contenedorDireccion");

const direccionCliente =
  document.getElementById("direccionCliente");

const mensajeCheckout =
  document.getElementById("mensajeCheckout");

const botonConfirmarCompra =
  document.getElementById("botonConfirmarCompra");

let carrito = leerCarrito();

function leerCarrito() {
  try {
    const guardado = localStorage.getItem("carritoTienda");
    return guardado ? JSON.parse(guardado) : [];
  } catch (error) {
    console.error(error);
    return [];
  }
}

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2
  }).format(Number(valor));
}

function escaparHTML(texto) {
  const elemento = document.createElement("div");
  elemento.textContent = texto ?? "";
  return elemento.innerHTML;
}

function mostrarResumen() {
  resumenProductos.innerHTML = "";

  if (carrito.length === 0) {
    window.location.href = "index.html";
    return;
  }

  let total = 0;

  carrito.forEach((item) => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;

    const elemento = document.createElement("div");
    elemento.className = "item-resumen";

    elemento.innerHTML = `
      <div>
        <h3>${escaparHTML(item.nombre)}</h3>
        <p>
          ${item.cantidad} × ${formatearPrecio(item.precio)}
        </p>
      </div>

      <strong>
        ${formatearPrecio(subtotal)}
      </strong>
    `;

    resumenProductos.appendChild(elemento);
  });

  totalCheckout.textContent = formatearPrecio(total);
}

function actualizarModalidadEntrega() {
  const modalidad = document.querySelector(
    'input[name="modalidadEntrega"]:checked'
  ).value;

  const esEnvio = modalidad === "envio";

  contenedorDireccion.classList.toggle("oculto", !esEnvio);
  direccionCliente.required = esEnvio;

  if (!esEnvio) {
    direccionCliente.value = "";
  }
}

function mostrarMensaje(texto, tipo = "error") {
  mensajeCheckout.textContent = texto;
  mensajeCheckout.className = `mensaje-checkout ${tipo}`;
}

function limpiarMensaje() {
  mensajeCheckout.textContent = "";
  mensajeCheckout.className = "mensaje-checkout";
}

document
  .querySelectorAll('input[name="modalidadEntrega"]')
  .forEach((radio) => {
    radio.addEventListener("change", actualizarModalidadEntrega);
  });

formularioCheckout.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  limpiarMensaje();

  if (carrito.length === 0) {
    mostrarMensaje("El carrito está vacío.");
    return;
  }

  const nombre = document
    .getElementById("nombreCliente")
    .value
    .trim();

  const telefono = document
    .getElementById("telefonoCliente")
    .value
    .trim();

  const email = document
    .getElementById("emailCliente")
    .value
    .trim();

  const modalidadEntrega = document.querySelector(
    'input[name="modalidadEntrega"]:checked'
  ).value;

  const metodoPago = document.querySelector(
    'input[name="metodoPago"]:checked'
  ).value;

  const direccion = direccionCliente.value.trim();

  const observaciones = document
    .getElementById("observacionesCliente")
    .value
    .trim();

  if (modalidadEntrega === "envio" && direccion.length < 5) {
    mostrarMensaje("Ingresá una dirección válida.");
    return;
  }

  botonConfirmarCompra.disabled = true;
  botonConfirmarCompra.textContent = "Generando orden...";

  const items = carrito.map((item) => ({
    producto_id: item.producto_id,
    cantidad: item.cantidad
  }));

  const { data, error } = await clienteSupabase.rpc(
    "crear_orden",
    {
      p_nombre_cliente: nombre,
      p_telefono: telefono,
      p_email: email || null,
      p_modalidad_entrega: modalidadEntrega,
      p_direccion: direccion || null,
      p_metodo_pago: metodoPago,
      p_observaciones: observaciones || null,
      p_items: items
    }
  );

  if (error) {
    console.error(error);

    mostrarMensaje(
      error.message ||
      "No se pudo generar la orden. Intentá nuevamente."
    );

    botonConfirmarCompra.disabled = false;
    botonConfirmarCompra.textContent = "Generar orden";
    return;
  }

  localStorage.removeItem("carritoTienda");

  localStorage.setItem(
    "ultimaOrden",
    JSON.stringify(data)
  );

  window.location.href = "orden.html";
});

actualizarModalidadEntrega();
mostrarResumen();
