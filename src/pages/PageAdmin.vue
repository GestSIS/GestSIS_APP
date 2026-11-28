<template>
  <div class="container-fluid">
    <div class="row">
      <div class="sm:col-6">
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb m-5">
            <li class="breadcrumb-item">
              <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
            </li>
            <li class="breadcrumb-divider" aria-hidden="true"></li>
            <li class="breadcrumb-item active" aria-current="page">
              <span class="breadcrumb-link active">Admin</span>
            </li>
          </ol>
        </nav>
      </div>
    </div>

    <div class="row">
      <div class="md:col-12">
        <base-navigation-tab
          :routes="[
            { to: { name: 'admin-organisations' }, texte: 'Organisations' },
            { to: { name: 'admin-users' }, texte: 'Utilisateurs' },
            { to: { name: 'admin-2fa' }, texte: '2FA' },
            { to: { name: 'admin-tokens' }, texte: 'Tokens' },
          ]"
        />
        <div id="nav-tabContent" class="tab-content">
          <div class="tab-pane fade show active" role="tabpanel">
            <div class="col-12">
              <router-view />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
