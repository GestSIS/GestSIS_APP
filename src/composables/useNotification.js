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
  const duration = 5000;
  toasts.push({ id, type, message, duration });
  setTimeout(() => remove(id), duration);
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
