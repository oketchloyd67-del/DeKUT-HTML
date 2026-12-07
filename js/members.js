/**
 * MemberData - Client-side data layer using localStorage
 * Stores member registrations in localStorage (JSON-based, no database)
 */

const MemberData = (() => {
  const STORAGE_KEY = 'fitlife_members';
  const TIMESTAMP_KEY = 'fitlife_members_timestamp';

  function getMembers() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('MemberData: Error reading localStorage', e);
      return [];
    }
  }

  function saveMember(memberData) {
    try {
      const members = getMembers();
      const newMember = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        ...memberData,
        timestamp: new Date().toISOString()
      };
      members.push(newMember);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
      localStorage.setItem(TIMESTAMP_KEY, new Date().toISOString());
      return newMember;
    } catch (e) {
      console.warn('MemberData: Error saving member', e);
      return null;
    }
  }

  function getMemberCount() {
    return getMembers().length;
  }

  function clearAll() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TIMESTAMP_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  // Export all members as JSON (for export/backup purposes)
  function exportMembers() {
    const members = getMembers();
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
    exportMembers
  };
})();
