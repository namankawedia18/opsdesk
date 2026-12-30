const STATUS_META = {
  OPEN: { label: 'Open', tone: 'open' },
  IN_PROGRESS: { label: 'In Progress', tone: 'in-progress' },
  WAITING_FOR_USER: { label: 'Waiting for User', tone: 'waiting' },
  RESOLVED: { label: 'Resolved', tone: 'resolved' },
  CLOSED: { label: 'Closed', tone: 'closed' },
};

const PRIORITY_META = {
  LOW: { label: 'Low', tone: 'low' },
  MEDIUM: { label: 'Medium', tone: 'medium' },
  HIGH: { label: 'High', tone: 'high' },
  CRITICAL: { label: 'Critical', tone: 'critical' },
};

const ROLE_META = {
  EMPLOYEE: {
    label: 'Employee',
    heading: 'My Incidents',
    subtitle: 'Viewing IT incidents created by your account.',
  },
  IT_AGENT: {
    label: 'IT Agent',
    heading: 'All Incidents',
    subtitle: 'Viewing all organization incidents across teams.',
  },
  ADMIN: {
    label: 'Admin',
    heading: 'All Incidents',
    subtitle: 'Viewing all organization incidents with administrative scope.',
  },
};

export const INCIDENT_STATUS_OPTIONS = [
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
  'RESOLVED',
  'CLOSED',
];

export const INCIDENT_PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const USER_ROLE_OPTIONS = ['EMPLOYEE', 'IT_AGENT', 'ADMIN'];

const STATUS_TRANSITIONS = {
  OPEN: ['IN_PROGRESS', 'CLOSED'],
  IN_PROGRESS: ['WAITING_FOR_USER', 'RESOLVED'],
  WAITING_FOR_USER: ['IN_PROGRESS', 'RESOLVED'],
  RESOLVED: ['CLOSED', 'OPEN'],
  CLOSED: ['OPEN'],
};

export function getAllowedNextStatuses(currentStatus) {
  return STATUS_TRANSITIONS[currentStatus] ?? [];
}

export function requiresStatusConfirmation(currentStatus, nextStatus) {
  return (
    nextStatus === 'CLOSED' ||
    (currentStatus === 'CLOSED' && Boolean(nextStatus) && nextStatus !== 'CLOSED')
  );
}

export function getStatusMeta(status) {
  return STATUS_META[status] ?? { label: status || 'Unknown', tone: 'closed' };
}

export function getPriorityMeta(priority) {
  return (
    PRIORITY_META[priority] ?? { label: priority || 'Unknown', tone: 'low' }
  );
}

export function getRoleMeta(role) {
  return (
    ROLE_META[role] ?? {
      label: role || 'User',
      heading: 'Incidents',
      subtitle: 'Viewing accessible IT incidents.',
    }
  );
}

export function formatIncidentDate(isoDate) {
  if (!isoDate) {
    return '—';
  }

  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function formatAssignedAgent(assignedTo) {
  if (assignedTo === null || assignedTo === undefined) {
    return 'Unassigned';
  }
  return `Agent #${assignedTo}`;
}

export function canEditIncident(user, incident) {
  if (!user || !incident || user.is_active === false) {
    return false;
  }

  if (user.role === 'ADMIN') {
    return true;
  }

  if (user.role === 'EMPLOYEE') {
    return incident.created_by === user.id;
  }

  if (user.role === 'IT_AGENT') {
    return incident.assigned_to === user.id;
  }

  return false;
}

export function canAssignIncident(user) {
  return Boolean(user && user.is_active !== false && user.role === 'ADMIN');
}

export function canAccessIncidentComments(user, incident) {
  if (!user || !incident || user.is_active === false) {
    return false;
  }

  if (user.role === 'ADMIN') {
    return true;
  }

  if (user.role === 'EMPLOYEE') {
    return incident.created_by === user.id;
  }

  if (user.role === 'IT_AGENT') {
    return incident.assigned_to === user.id;
  }

  return false;
}

export function canUpdateIncidentStatus(user, incident) {
  if (!user || !incident || user.is_active === false) {
    return false;
  }

  if (user.role === 'ADMIN') {
    return true;
  }

  if (user.role === 'IT_AGENT') {
    return incident.assigned_to === user.id;
  }

  return false;
}
