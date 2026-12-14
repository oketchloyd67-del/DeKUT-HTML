/**
 * MemberData - API-based data layer using server-side JSON storage
 * Stores member registrations via REST API to server
 */

const MemberData = (() => {
  const API_BASE = window.FITLIFE_API_BASE || '/api';

  async function getMembers() {
    try {
      const response = await fetch(`${API_BASE}/members`);
      if (!response.ok) throw new Error('Failed to fetch members');
      return await response.json();
    } catch (e) {
      console.warn('MemberData: Error fetching members', e);
      // Fallback to localStorage for offline/demo mode
      try {
        const data = localStorage.getItem('fitlife_members_offline');
        return data ? JSON.parse(data) : [];
      } catch (e2) {
        return [];
      }
    }
  }

  async function saveMember(memberData) {
    try {
      const response = await fetch(`${API_BASE}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberData)
      });
      
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.error || 'Failed to save member');
      }
      const result = await response.json();
      
      // Also save to localStorage as fallback
      try {
        const offline = JSON.parse(localStorage.getItem('fitlife_members_offline') || '[]');
        offline.push(result.member);
        localStorage.setItem('fitlife_members_offline', JSON.stringify(offline));
      } catch (e) {}
      
      return result.member;
    } catch (e) {
      console.warn('MemberData: Error saving member via API, using localStorage fallback', e);
      // Fallback to localStorage
      try {
        const offline = JSON.parse(localStorage.getItem('fitlife_members_offline') || '[]');
        const newMember = {
          id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
          ...memberData,
          timestamp: new Date().toISOString(),
          active: true
        };
        offline.push(newMember);
        localStorage.setItem('fitlife_members_offline', JSON.stringify(offline));
        return newMember;
      } catch (e2) {
        return null;
      }
    }
  }

  async function getMemberCount() {
    try {
      const response = await fetch(`${API_BASE}/members/count`);
      if (!response.ok) throw new Error('Failed to fetch count');
      const data = await response.json();
      return data.count;
    } catch (e) {
      console.warn('MemberData: Error fetching count', e);
      // Fallback to localStorage
      try {
        const data = localStorage.getItem('fitlife_members_offline');
        return data ? JSON.parse(data).length : 0;
      } catch (e2) {
        return 0;
      }
    }
  }

  async function clearAll() {
    try {
      const response = await fetch(`${API_BASE}/members`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to clear members');
      localStorage.removeItem('fitlife_members_offline');
      return true;
    } catch (e) {
      console.warn('MemberData: Error clearing members via API', e);
      return false;
    }
  }

  async function deleteMember(id) {
    try {
      const response = await fetch(`${API_BASE}/members/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete member');
      return true;
    } catch (e) {
      console.warn('MemberData: Error deleting member via API', e);
      // Fallback to localStorage
      try {
        const offline = JSON.parse(localStorage.getItem('fitlife_members_offline') || '[]');
        const filtered = offline.filter(m => m.id !== id);
        localStorage.setItem('fitlife_members_offline', JSON.stringify(filtered));
        return true;
      } catch (e2) {
        return false;
      }
    }
  }

  async function updateMember(id, updates) {
    try {
      const response = await fetch(`${API_BASE}/members/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (!response.ok) throw new Error('Failed to update member');
      return await response.json();
    } catch (e) {
      console.warn('MemberData: Error updating member via API', e);
      // Fallback to localStorage
      try {
        const offline = JSON.parse(localStorage.getItem('fitlife_members_offline') || '[]');
        const index = offline.findIndex(m => m.id === id);
        if (index !== -1) {
          offline[index] = { ...offline[index], ...updates };
          localStorage.setItem('fitlife_members_offline', JSON.stringify(offline));
          return { success: true, member: offline[index] };
        }
        return null;
      } catch (e2) {
        return null;
      }
    }
  }

  // Export all members as JSON (for export/backup purposes)
  async function exportMembers() {
    const members = await getMembers();
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      totalMembers: members.length,
      members: members
    }, null, 2);
  }

  return {
    getMembers,
    saveMember,
    getMemberCount,
    clearAll,
    deleteMember,
    updateMember,
    exportMembers
  };
})();
