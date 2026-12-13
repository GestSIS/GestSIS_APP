import { defineStore } from "pinia";
import AdminService from "../../services/AdminService";

export const useAdminStore = defineStore("admin", {
  state: () => ({
    organisations: [],
    roles: [],
    users: [],
    contacts: {},
    params: {},
    stockage: {},
    twoFactorPolicy: { enforcedAt: null },
    twoFactorStats: null,
  }),
  actions: {
    async loadAllOrganisations() {
      const data = await AdminService.getOrganisations();
      this.organisations = data;
      return data;
    },
    async addOrganisation(organisation) {
      const data = await AdminService.addOrganisation(organisation);
      this.organisations.push(data);
      return data;
    },
    async editOrganisation(organisation) {
      const data = await AdminService.editOrganisation(organisation);
      const index = this.organisations.findIndex((s) => s.id === organisation.id);
      if (index !== -1) {
        this.organisations[index] = data;
      }
      return data;
    },
    async loadAllUsers() {
      const data = await AdminService.getAllUsers();
      this.users = data;
      return data;
    },
    async loadAllRoles() {
      const data = await AdminService.getAllRoles();
      this.roles = data;
      return data;
    },
    async loadAllSisContacts() {
      const data = await AdminService.getAllSisContacts();
      this.contacts = data;
      return data;
    },
    async loadAllSisParams() {
      const data = await AdminService.getAllSisParams();
      this.params = data;
      return data;
    },
    async loadAllSisStockage() {
      const data = await AdminService.getAllSisStockage();
      this.stockage = data;
      return data;
    },
    async editUser(user) {
      const data = await AdminService.editUser(user);
      const index = this.users.findIndex((u) => u.id === user.id);
      if (index !== -1) {
        this.users[index] = data;
      }
      return data;
    },
    async deleteUser(userId) {
      await AdminService.deleteUser(userId);
      this.users = this.users.filter((u) => u.id !== userId);
    },
    async addUserRole(userId, roleId) {
      const data = await AdminService.addUserRole({ user_id: userId, role_id: roleId });
      const user = this.users.find((u) => u.id === userId);
      if (user) {
        user.user_roles = [...(user.user_roles || []), data];
      }
      return data;
    },
    async removeUserRole(userRole) {
      await AdminService.removeUserRole(userRole.id);
      const user = this.users.find((u) => u.id === userRole.user_id);
      if (user) {
        user.user_roles = (user.user_roles || []).filter((r) => r.id !== userRole.id);
      }
    },
    async removeSapeur(sapeurLink) {
      await AdminService.removeSapeur(sapeurLink.id);
      const user = this.users.find((u) => u.id === sapeurLink.user_id);
      if (user) {
        user.sapeur = (user.sapeur || []).filter((s) => s.id !== sapeurLink.id);
      }
    },
    async loadTwoFactorPolicy() {
      const data = await AdminService.getTwoFactorPolicy();
      this.twoFactorPolicy = data;
      return data;
    },
    async updateTwoFactorPolicy(enforcedAt) {
      const data = await AdminService.updateTwoFactorPolicy(enforcedAt);
      this.twoFactorPolicy = data;
      return data;
    },
    async loadTwoFactorStats() {
      const data = await AdminService.getTwoFactorStats();
      this.twoFactorStats = data;
      return data;
    },
    async grantTwoFactorExemption(userId, reason, until) {
      const data = await AdminService.grantTwoFactorExemption(userId, reason, until);
      const user = this.users.find((u) => u.id === userId);
      if (user) {
        Object.assign(user, data);
      }
      return data;
    },
    async revokeTwoFactorExemption(userId) {
      await AdminService.revokeTwoFactorExemption(userId);
      const user = this.users.find((u) => u.id === userId);
      if (user) {
        user.two_factor_exempt = false;
        user.two_factor_exempt_reason = null;
        user.two_factor_exempt_until = null;
      }
    },
    async updateSessionPolicy(userId, maxDays) {
      const data = await AdminService.updateSessionPolicy(userId, maxDays);
      const user = this.users.find((u) => u.id === userId);
      if (user) {
        Object.assign(user, data);
      }
      return data;
    },
    async revokeAllSessions(userId) {
      return AdminService.revokeAllSessions(userId);
    },
  },
});
