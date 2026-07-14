const numeroOrden = document.getElementById("numeroOrden");
const totalOrden = document.getElementById("totalOrden");
const contenidoPago = document.getElementById("contenidoPago");

let orden = leerUltimaOrden();

function leerUltimaOrden() {
  try {
    const guardada = localStorage.getItem("ultimaOrden");
    return guardada ? JSON.parse(guardada) : null;
  } catch (error) {
    console.error(error);
    return null;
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

async function cargarOrden() {
  if (!orden || !orden.numero_orden) {
    window.location.href = "index.html";
    return;
  }

  numeroOrden.textContent = orden.numero_orden;
  totalOrden.textContent = formatearPrecio(orden.total);

  if (orden.metodo_pago === "transferencia") {
    await mostrarTransferencia();
  } else {
    mostrarEfectivo();
  }
}

async function mostrarTransferencia() {
  contenidoPago.innerHTML = `
    <div class="mensaje">
      Cargando datos para la transferencia...
    </div>
  `;

  const { data, error } = await clienteSupabase
    .from("configuracion_tienda")
    .select(`
      whatsapp,
      alias_transferencia,
      cvu_transferencia,
      titular_transferencia
    `)
    .eq("activo", true)
    .limit(1)
    .maybeSingle();

  if (error || !data) {
    console.error(error);

    contenidoPago.innerHTML = `
      <div class="aviso-pago aviso-error">
        No pudimos cargar los datos para la transferencia.
        Comunicate con la tienda indicando tu número de orden.
      </div>
    `;

    return;
  }

  const alias = escaparHTML(data.alias_transferencia || "");
  const cvu = escaparHTML(data.cvu_transferencia || "");
  const titular = escaparHTML(data.titular_transferencia || "");

  const mensajeWhatsApp = encodeURIComponent(
    `Hola, realicé el pago de la orden ${orden.numero_orden} ` +
    `por un total de ${formatearPrecio(orden.total)}. ` +
    `Adjunto el comprobante de transferencia.`
  );

  const enlaceWhatsApp =
    `https://wa.me/${data.whatsapp}?text=${mensajeWhatsApp}`;

  contenidoPago.innerHTML = `
    <div class="pago-transferencia">

      <div class="aviso-pago">
        <strong>Tu pago todavía no está confirmado.</strong>

        <p>
          Transferí el total indicado y después enviá el
          comprobante por WhatsApp junto con tu número de orden.
        </p>
      </div>

      <h2>Datos para transferir</h2>

      <div class="dato-transferencia">
        <span>Alias</span>

        <div>
          <strong>${alias || "No informado"}</strong>

          ${
            alias
              ? `
                <button
                  type="button"
                  class="boton-copiar"
                  data-copiar="${alias}"
                >
                  Copiar
                </button>
              `
              : ""
          }
        </div>
      </div>

      <div class="dato-transferencia">
        <span>CVU</span>

        <div>
          <strong>${cvu || "No informado"}</strong>

          ${
            cvu
              ? `
                <button
                  type="button"
                  class="boton-copiar"
                  data-copiar="${cvu}"
                >
                  Copiar
                </button>
              `
              : ""
          }
        </div>
      </div>

      <div class="dato-transferencia">
        <span>Titular</span>
        <strong>${titular || "No informado"}</strong>
      </div>

      <a
        href="${enlaceWhatsApp}"
        target="_blank"
        rel="noopener noreferrer"
        class="boton-whatsapp"
      >
        Enviar comprobante por WhatsApp
      </a>

      <p class="aclaracion-comprobante">
        Al abrir WhatsApp, adjuntá manualmente la captura o
        archivo del comprobante antes de enviar el mensaje.
      </p>

    </div>
  `;

  activarBotonesCopiar();
}

function mostrarEfectivo() {
  contenidoPago.innerHTML = `
    <div class="pago-efectivo">

      <div class="aviso-pago">
        <strong>Elegiste pagar en efectivo.</strong>

        <p>
          El pago se coordinará al retirar o recibir tu pedido.
          Guardá tu número de orden para identificar la compra.
        </p>
      </div>

    </div>
  `;
}

function activarBotonesCopiar() {
  document.querySelectorAll(".boton-copiar").forEach((boton) => {
    boton.addEventListener("click", async () => {
      const texto = boton.dataset.copiar;

      try {
        await navigator.clipboard.writeText(texto);

        const textoAnterior = boton.textContent;
        boton.textContent = "Copiado";

        setTimeout(() => {
          boton.textContent = textoAnterior;
        }, 1500);
      } catch (error) {
        console.error(error);
        alert("No se pudo copiar automáticamente.");
      }
    });
  });
}

cargarOrden();