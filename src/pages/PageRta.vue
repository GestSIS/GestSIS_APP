<template>
  <div class="container-fluid">
    <div class="row">
      <div class="md:col-6">
        <ol class="breadcrumb m-5">
          <li class="breadcrumb-item">
            <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
          </li>
          <li class="breadcrumb-divider" aria-hidden="true"></li>
          <li class="breadcrumb-item active" aria-current="page">
            <span class="breadcrumb-link active">Mutations RTA</span>
          </li>
        </ol>
      </div>
      <div class="md:col-4 d-flex justify-content-end"></div>
    </div>
    <div class="row">
      <div class="md:col-12">
        <base-navigation-tab
          :routes="[
            { to: { name: 'rta-mutations' }, texte: 'Mutations' },
            { to: { name: 'rta-gestsis' }, texte: 'GestSIS' },
            { to: { name: 'rta-reference' }, texte: 'Référence' },
            { to: { name: 'rta-fichiers' }, texte: 'Fichiers' },
            { to: { name: 'rta-demandes' }, texte: 'Demandes' },
            { to: { name: 'rta-agriculteurs' }, texte: 'Agriculteurs' },
          ]"
        />
        <div id="nav-tabContent" class="tab-content">
          <div class="tab-pane fade show active mb-5" role="tabpanel">
            <router-view />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
