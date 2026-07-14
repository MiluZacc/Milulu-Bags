const listaProductos = document.getElementById("listaProductos");
const mensajeProductos = document.getElementById("mensajeProductos");
const buscadorProductos = document.getElementById("buscadorProductos");

const botonCarrito = document.getElementById("botonCarrito");
const cantidadCarrito = document.getElementById("cantidadCarrito");
const panelCarrito = document.getElementById("panelCarrito");
const cerrarCarrito = document.getElementById("cerrarCarrito");
const fondoPanel = document.getElementById("fondoPanel");

const itemsCarrito = document.getElementById("itemsCarrito");
const totalCarrito = document.getElementById("totalCarrito");
const finalizarCompra = document.getElementById("finalizarCompra");

let productos = [];
let carrito = leerCarrito();

function leerCarrito() {
  try {
    const guardado = localStorage.getItem("carritoTienda");
    return guardado ? JSON.parse(guardado) : [];
  } catch (error) {
    console.error("No se pudo leer el carrito:", error);
    return [];
  }
}

function guardarCarrito() {
  localStorage.setItem("carritoTienda", JSON.stringify(carrito));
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

async function cargarProductos() {
  mensajeProductos.style.display = "block";
  mensajeProductos.textContent = "Cargando productos...";
  listaProductos.innerHTML = "";

  const { data, error } = await clienteSupabase
    .from("productos")
    .select(`
      id,
      nombre,
      descripcion,
      precio,
      stock,
      imagen,
      destacado,
      categorias (
        nombre
      )
    `)
    .eq("activo", true)
    .order("destacado", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    console.error(error);

    mensajeProductos.textContent =
      "No pudimos cargar los productos. Revisá la conexión con Supabase.";

    return;
  }

  productos = data ?? [];

  mostrarProductos(productos);
  actualizarCarrito();
}

function mostrarProductos(lista) {
  listaProductos.innerHTML = "";

  if (lista.length === 0) {
    mensajeProductos.style.display = "block";
    mensajeProductos.textContent = "No hay productos disponibles.";
    return;
  }

  mensajeProductos.style.display = "none";

  lista.forEach((producto) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-producto";

    const nombre = escaparHTML(producto.nombre);
    const descripcion = escaparHTML(
      producto.descripcion || "Sin descripción."
    );

    const categoria = escaparHTML(
      producto.categorias?.nombre || "Producto"
    );

    const imagen = producto.imagen
      ? `
        <div class="imagen-producto">
          <img
            src="${escaparHTML(producto.imagen)}"
            alt="${nombre}"
            loading="lazy"
          >
        </div>
      `
      : `
        <div class="imagen-producto" aria-hidden="true">
          ${nombre.charAt(0).toUpperCase()}
        </div>
      `;

    tarjeta.innerHTML = `
      ${imagen}

      <div class="contenido-producto">
        <p class="categoria-producto">${categoria}</p>

        <h3 class="nombre-producto">${nombre}</h3>

        <p class="descripcion-producto">
          ${descripcion}
        </p>

        <div class="pie-producto">
          <span class="precio-producto">
            ${formatearPrecio(producto.precio)}
          </span>

          <button
            type="button"
            class="boton-agregar"
            data-producto-id="${producto.id}"
            ${producto.stock <= 0 ? "disabled" : ""}
          >
            ${producto.stock <= 0 ? "Sin stock" : "Agregar"}
          </button>
        </div>

        <p class="stock-producto">
          ${
            producto.stock > 0
              ? `${producto.stock} disponibles`
              : "Producto sin stock"
          }
        </p>
      </div>
    `;

    listaProductos.appendChild(tarjeta);
  });

  document.querySelectorAll(".boton-agregar").forEach((boton) => {
    boton.addEventListener("click", () => {
      agregarAlCarrito(Number(boton.dataset.productoId));
    });
  });
}

function agregarAlCarrito(productoId) {
  const producto = productos.find((item) => item.id === productoId);

  if (!producto || producto.stock <= 0) {
    return;
  }

  const itemExistente = carrito.find(
    (item) => item.producto_id === productoId
  );

  if (itemExistente) {
    if (itemExistente.cantidad >= producto.stock) {
      alert("No hay más stock disponible de este producto.");
      return;
    }

    itemExistente.cantidad += 1;
  } else {
    carrito.push({
      producto_id: producto.id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      stock: producto.stock,
      cantidad: 1
    });
  }

  guardarCarrito();
  actualizarCarrito();
  abrirPanelCarrito();
}

function cambiarCantidad(productoId, cambio) {
  const item = carrito.find(
    (producto) => producto.producto_id === productoId
  );

  if (!item) {
    return;
  }

  const nuevaCantidad = item.cantidad + cambio;

  if (nuevaCantidad < 1) {
    eliminarDelCarrito(productoId);
    return;
  }

  if (nuevaCantidad > item.stock) {
    alert("No hay más stock disponible.");
    return;
  }

  item.cantidad = nuevaCantidad;

  guardarCarrito();
  actualizarCarrito();
}

function eliminarDelCarrito(productoId) {
  carrito = carrito.filter(
    (producto) => producto.producto_id !== productoId
  );

  guardarCarrito();
  actualizarCarrito();
}

function actualizarCarrito() {
  itemsCarrito.innerHTML = "";

  const cantidadTotal = carrito.reduce(
    (total, item) => total + item.cantidad,
    0
  );

  const precioTotal = carrito.reduce(
    (total, item) => total + item.precio * item.cantidad,
    0
  );

  cantidadCarrito.textContent = cantidadTotal;
  totalCarrito.textContent = formatearPrecio(precioTotal);
  finalizarCompra.disabled = carrito.length === 0;

  if (carrito.length === 0) {
    itemsCarrito.innerHTML = `
      <p class="carrito-vacio">
        Todavía no agregaste productos.
      </p>
    `;

    return;
  }

  carrito.forEach((item) => {
    const elemento = document.createElement("div");
    elemento.className = "item-carrito";

    elemento.innerHTML = `
      <div>
        <h3>${escaparHTML(item.nombre)}</h3>

        <p>
          ${formatearPrecio(item.precio)} cada uno
        </p>

        <div class="controles-cantidad">
          <button
            type="button"
            data-accion="restar"
            data-producto-id="${item.producto_id}"
            aria-label="Restar una unidad"
          >
            −
          </button>

          <strong>${item.cantidad}</strong>

          <button
            type="button"
            data-accion="sumar"
            data-producto-id="${item.producto_id}"
            aria-label="Agregar una unidad"
          >
            +
          </button>
        </div>

        <button
          type="button"
          class="eliminar-item"
          data-accion="eliminar"
          data-producto-id="${item.producto_id}"
        >
          Eliminar
        </button>
      </div>

      <strong>
        ${formatearPrecio(item.precio * item.cantidad)}
      </strong>
    `;

    itemsCarrito.appendChild(elemento);
  });

  itemsCarrito
    .querySelectorAll("[data-accion]")
    .forEach((boton) => {
      boton.addEventListener("click", () => {
        const productoId = Number(boton.dataset.productoId);
        const accion = boton.dataset.accion;

        if (accion === "sumar") {
          cambiarCantidad(productoId, 1);
        }

        if (accion === "restar") {
          cambiarCantidad(productoId, -1);
        }

        if (accion === "eliminar") {
          eliminarDelCarrito(productoId);
        }
      });
    });
}

function abrirPanelCarrito() {
  panelCarrito.classList.add("abierto");
  fondoPanel.classList.add("visible");
  document.body.style.overflow = "hidden";
}

function cerrarPanelCarrito() {
  panelCarrito.classList.remove("abierto");
  fondoPanel.classList.remove("visible");
  document.body.style.overflow = "";
}

buscadorProductos.addEventListener("input", () => {
  const texto = buscadorProductos.value
    .trim()
    .toLowerCase();

  const filtrados = productos.filter((producto) => {
    const contenido = `
      ${producto.nombre}
      ${producto.descripcion || ""}
      ${producto.categorias?.nombre || ""}
    `.toLowerCase();

    return contenido.includes(texto);
  });

  mostrarProductos(filtrados);
});

botonCarrito.addEventListener("click", abrirPanelCarrito);
cerrarCarrito.addEventListener("click", cerrarPanelCarrito);
fondoPanel.addEventListener("click", cerrarPanelCarrito);

finalizarCompra.addEventListener("click", () => {
  if (carrito.length === 0) {
    return;
  }

  window.location.href = "checkout.html";
});

cargarProductos();