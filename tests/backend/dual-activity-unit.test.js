const User = require('../models/User');

describe('Dual Activity System - Unit Tests', () => {
  describe('User Model Methods', () => {
    let mockUser;

    beforeEach(() => {
      // Create a mock user object with the necessary properties
      mockUser = {
        email: 'test@example.com',
        roles: [],
        isActive: true,
        adminActive: true,
        hasRole: User.schema.methods.hasRole,
        hasAnyRole: User.schema.methods.hasAnyRole,
        canAccessAdmin: User.schema.methods.canAccessAdmin,
        canAccessUser: User.schema.methods.canAccessUser
      };
    });

    describe('canAccessAdmin()', () => {
      test('Owner should always have admin access regardless of adminActive status', () => {
        mockUser.roles = ['owner'];
        mockUser.adminActive = false;
        expect(mockUser.canAccessAdmin()).toBe(true);

        mockUser.adminActive = true;
        expect(mockUser.canAccessAdmin()).toBe(true);
      });

      test('Admin with adminActive true should have admin access', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.adminActive = true;
        expect(mockUser.canAccessAdmin()).toBe(true);
      });

      test('Admin with adminActive false should NOT have admin access', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.adminActive = false;
        expect(mockUser.canAccessAdmin()).toBe(false);
      });

      test('Regular user should NOT have admin access regardless of adminActive', () => {
        mockUser.roles = ['user'];
        mockUser.adminActive = true;
        expect(mockUser.canAccessAdmin()).toBe(false);

        mockUser.adminActive = false;
        expect(mockUser.canAccessAdmin()).toBe(false);
      });

      test('User with no roles should NOT have admin access', () => {
        mockUser.roles = [];
        mockUser.adminActive = true;
        expect(mockUser.canAccessAdmin()).toBe(false);
      });
    });

    describe('canAccessUser()', () => {
      test('Owner should always have user access regardless of isActive status', () => {
        mockUser.roles = ['owner'];
        mockUser.isActive = false;
        expect(mockUser.canAccessUser()).toBe(true);

        mockUser.isActive = true;
        expect(mockUser.canAccessUser()).toBe(true);
      });

      test('User with isActive true should have user access', () => {
        mockUser.roles = ['user'];
        mockUser.isActive = true;
        expect(mockUser.canAccessUser()).toBe(true);
      });

      test('User with isActive false should NOT have user access', () => {
        mockUser.roles = ['user'];
        mockUser.isActive = false;
        expect(mockUser.canAccessUser()).toBe(false);
      });

      test('Admin with isActive true should have user access', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.isActive = true;
        expect(mockUser.canAccessUser()).toBe(true);
      });

      test('Admin with isActive false should NOT have user access', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.isActive = false;
        expect(mockUser.canAccessUser()).toBe(false);
      });

      test('User with no roles but isActive true should have user access', () => {
        mockUser.roles = [];
        mockUser.isActive = true;
        expect(mockUser.canAccessUser()).toBe(true);
      });
    });

    describe('Dual Activity Scenarios', () => {
      test('Admin with adminActive false but isActive true should have user access only', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.adminActive = false;
        mockUser.isActive = true;

        expect(mockUser.canAccessAdmin()).toBe(false);
        expect(mockUser.canAccessUser()).toBe(true);
      });

      test('Admin with adminActive true but isActive false should have admin access only', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.adminActive = true;
        mockUser.isActive = false;

        expect(mockUser.canAccessAdmin()).toBe(true);
        expect(mockUser.canAccessUser()).toBe(false);
      });

      test('Admin with both adminActive and isActive false should have no access', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.adminActive = false;
        mockUser.isActive = false;

        expect(mockUser.canAccessAdmin()).toBe(false);
        expect(mockUser.canAccessUser()).toBe(false);
      });

      test('Admin with both adminActive and isActive true should have full access', () => {
        mockUser.roles = ['user', 'admin'];
        mockUser.adminActive = true;
        mockUser.isActive = true;

        expect(mockUser.canAccessAdmin()).toBe(true);
        expect(mockUser.canAccessUser()).toBe(true);
      });
    });

    describe('Edge Cases', () => {
      test('User with undefined adminActive should default to true for owners', () => {
        mockUser.roles = ['owner'];
        mockUser.adminActive = undefined;
        expect(mockUser.canAccessAdmin()).toBe(true);
      });

      test('User with undefined isActive should default to true for owners', () => {
        mockUser.roles = ['owner'];
        mockUser.isActive = undefined;
        expect(mockUser.canAccessUser()).toBe(true);
      });

      test('Regular user with undefined adminActive should not affect admin access', () => {
        mockUser.roles = ['user'];
        mockUser.adminActive = undefined;
        expect(mockUser.canAccessAdmin()).toBe(false);
      });

      test('User with multiple admin roles should still respect adminActive flag', () => {
        mockUser.roles = ['user', 'admin', 'moderator'];
        mockUser.adminActive = false;
        expect(mockUser.canAccessAdmin()).toBe(false);

        mockUser.adminActive = true;
        expect(mockUser.canAccessAdmin()).toBe(true);
      });
    });
  });

  describe('hasAnyRole() method', () => {
    let mockUser;

    beforeEach(() => {
      mockUser = {
        roles: ['user', 'admin'],
        hasRole: User.schema.methods.hasRole,
        hasAnyRole: User.schema.methods.hasAnyRole
      };
    });

    test('Should return true if user has any of the specified roles', () => {
      expect(mockUser.hasAnyRole(['admin'])).toBe(true);
      expect(mockUser.hasAnyRole(['user'])).toBe(true);
      expect(mockUser.hasAnyRole(['admin', 'owner'])).toBe(true);
    });

    test('Should return false if user has none of the specified roles', () => {
      expect(mockUser.hasAnyRole(['owner'])).toBe(false);
      expect(mockUser.hasAnyRole(['moderator'])).toBe(false);
      expect(mockUser.hasAnyRole(['owner', 'moderator'])).toBe(false);
    });

    test('Should handle empty roles array', () => {
      mockUser.roles = [];
      expect(mockUser.hasAnyRole(['admin'])).toBe(false);
      expect(mockUser.hasAnyRole(['user'])).toBe(false);
    });

    test('Should handle empty check array', () => {
      expect(mockUser.hasAnyRole([])).toBe(false);
    });
  });
});
