import Swal from "sweetalert2/dist/sweetalert2.esm.js";
import "sweetalert2/dist/sweetalert2.min.css";
// Solo diálogos. No modifica hojas CSS ni componentes del diseño original.
export async function confirmAction(
  title,
  text,
  confirmButtonText = "Sí, continuar",
) {
  const result = await Swal.fire({
    title,
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: "Cancelar",
    focusCancel: true,
    reverseButtons: true,
  });
  return result.isConfirmed;
}
export const showError = (message) =>
  Swal.fire({
    title: "No se pudo completar",
    text: message,
    icon: "error",
    confirmButtonText: "Entendido",
  });
export const showInfo = (message) =>
  Swal.fire({
    title: "Información",
    text: message,
    icon: "info",
    confirmButtonText: "Entendido",
  });
export const notifySuccess = (title) =>
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });

export async function confirmPassword(){
 const result=await Swal.fire({title:"Confirma tu contraseña",text:"Necesaria para cambiar tu correo de acceso.",input:"password",inputAttributes:{autocomplete:"current-password",maxlength:128},showCancelButton:true,confirmButtonText:"Continuar",cancelButtonText:"Cancelar"});
 return result.isConfirmed ? result.value : null;
}
