import { reactive } from "vue";

const toasts = reactive([]);
let nextId = 0;

const remove = (id) => {
  const index = toasts.findIndex((toast) => toast.id === id);
  if (index !== -1) {
    toasts.splice(index, 1);
  }
};

const add = (type, message) => {
  const id = nextId++;
  toasts.push({ id, type, message });
  setTimeout(() => remove(id), 5000);
};

const notify = {
  toasts,
  remove,
  success: (message) => add("success", message),
  info: (message) => add("info", message),
  warning: (message) => add("warning", message),
  alert: (message) => add("alert", message),
};

export function useNotification() {
  return notify;
}
