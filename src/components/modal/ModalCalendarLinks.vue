<script setup>
import { onMounted, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useNotification } from "../../composables/useNotification.js";
import { useSubmit } from "../../composables/useSubmit.js";
import IcsTokenService from "../../services/IcsTokenService.js";
import { DOC_URL } from "../../http/Env.js";
import { useClipboard } from "../../composables/useClipboard.js";

const { copy } = useClipboard();

const authStore = useAuthStore();
const awn = useNotification();
const { isSubmitting, submit } = useSubmit();
const { closeModal } = useModalStore();

const loading = ref(true);
const links = ref([]);
const confirmingSisKey = ref(null);

const sisName = (sisKey) =>
  authStore.organisations.find((s) => s.org_key === sisKey)?.nom ?? sisKey;

const load = () => {
  loading.value = true;
  IcsTokenService.getMyIcsLinks()
    .then((res) => {
      links.value = res ?? [];
    })
    .catch(() => {
      awn.alert("Impossible de récupérer vos liens d'agenda");
    })
    .finally(() => {
      loading.value = false;
    });
};

onMounted(load);

const copyToClipboard = (text) => copy(text, "Lien copié dans le presse-papiers");

// webcal:// déclenche l'abonnement direct dans l'app calendrier native (mobile/desktop) au clic.
// Le bouton copier, lui, renvoie volontairement la version https:// (Google Calendar "Ajouter par
// URL" n'accepte pas toujours webcal:// proprement).
const webcalUrl = (url) => url.replace(/^https?:\/\//, "webcal://");

const regenerate = async (sisKey) => {
  const { ok } = await submit(
    () => IcsTokenService.regenerate(sisKey),
    "Impossible de régénérer ce lien",
    "Lien régénéré, l'ancien lien ne fonctionne plus",
  );
  if (ok) {
    confirmingSisKey.value = null;
    load();
  }
};
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">Mon agenda</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <p>
        Abonnez votre calendrier (Google, Outlook, Apple, ...) pour recevoir automatiquement vos
        exercices et séances.
        <a :href="`${DOC_URL}/guides/agenda-ics`" target="_blank">
          Comment m'abonner avec mon téléphone ou ordinateur ?
        </a>
      </p>

      <div v-if="loading" class="text-center py-5">Chargement...</div>
      <template v-else>
        <div v-for="link in links" :key="link.sis_key" class="mb-5">
          <label class="form-label">{{ sisName(link.sis_key) }}</label>
          <div class="input-group">
            <input
              type="text"
              class="form-control"
              :value="link.url"
              readonly
              aria-label="Copier dans le presse-papier"
            />
            <a
              class="btn-outline theme-secondary"
              :href="webcalUrl(link.url)"
              title="S'abonner directement (ouvre l'app calendrier)"
            >
              <font-awesome-icon :icon="['far', 'calendar-alt']" />
            </a>
            <button
              class="btn-outline theme-secondary"
              type="button"
              title="Copier"
              @click="copyToClipboard(link.url)"
            >
              <font-awesome-icon :icon="['far', 'clipboard']" />
            </button>
            <button
              class="btn-outline theme-secondary"
              type="button"
              title="Régénérer"
              @click="confirmingSisKey = link.sis_key"
            >
              <font-awesome-icon :icon="['fas', 'rotate']" />
            </button>
          </div>
          <div v-if="confirmingSisKey === link.sis_key" class="alert theme-warning mt-3 p-3">
            <div class="flex-grow-1">
              Régénérer ce lien cassera l'abonnement existant dans votre calendrier. Continuer ?
              <div class="mt-3">
                <button
                  class="btn-sm btn-solid theme-warning me-3"
                  type="button"
                  :disabled="isSubmitting"
                  @click="regenerate(link.sis_key)"
                >
                  Régénérer
                </button>
                <button
                  class="btn-sm btn-solid theme-secondary"
                  type="button"
                  @click="confirmingSisKey = null"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
        <p v-if="!links.length" class="fg-secondary">Aucun agenda disponible.</p>
      </template>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
    </div>
  </div>
</template>
