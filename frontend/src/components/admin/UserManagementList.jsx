import { useState } from 'react';
import {
  formatIncidentDate,
  getRoleMeta,
  USER_ROLE_OPTIONS,
} from '../../utils/incidentFormatters.js';

function UserRoleControl({
  userItem,
  isSelf,
  isRowBusy,
  isAnyBusy,
  onRoleChange,
}) {
  const [draftRole, setDraftRole] = useState(userItem.role);
  const roleMeta = getRoleMeta(userItem.role);
  const isChanged = draftRole !== userItem.role;

  if (isSelf) {
    return (
      <div className="dash-role-editor">
        <span className="dash-badge dash-user-role-badge">
          {roleMeta.label}
        </span>
        <span className="dash-self-note">Own role locked</span>
      </div>
    );
  }

  return (
    <div className="dash-role-editor">
      <select
        className="dash-control dash-role-select"
        aria-label={`Role for ${userItem.full_name}`}
        value={draftRole}
        disabled={isAnyBusy}
        onChange={(event) => setDraftRole(event.target.value)}
      >
        {USER_ROLE_OPTIONS.map((roleOption) => (
          <option key={roleOption} value={roleOption}>
            {getRoleMeta(roleOption).label} ({roleOption})
          </option>
        ))}
      </select>

      <button
        type="button"
        className="dash-primary-btn dash-btn-sm"
        disabled={isAnyBusy || !isChanged}
        onClick={() => onRoleChange(userItem, draftRole)}
      >
        {isRowBusy ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}

function UserAccountAction({
  userItem,
  isSelf,
  isRowBusy,
  isAnyBusy,
  onRequestDeactivate,
  onActivate,
}) {
  if (isSelf) {
    return <span className="dash-self-note">Current admin</span>;
  }

  if (userItem.is_active) {
    return (
      <button
        type="button"
        className="dash-btn-danger-outline"
        disabled={isAnyBusy}
        onClick={() => onRequestDeactivate(userItem)}
      >
        Deactivate
      </button>
    );
  }

  return (
    <button
      type="button"
      className="dash-refresh-btn dash-btn-sm"
      disabled={isAnyBusy}
      onClick={() => onActivate(userItem)}
    >
      {isRowBusy ? 'Activating...' : 'Activate'}
    </button>
  );
}

function UserStatusBadge({ isActive }) {
  return (
    <span
      className={[
        'dash-badge',
        isActive ? 'dash-user-status-active' : 'dash-user-status-inactive',
      ].join(' ')}
    >
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

export function UserManagementList({
  users,
  currentUserId,
  busyState,
  onRoleChange,
  onRequestDeactivate,
  onActivate,
}) {
  const isAnyBusy = Boolean(busyState?.userId);

  return (
    <>
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Status</th>
              <th scope="col">Registered</th>
              <th scope="col">Account Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((userItem) => {
              const isSelf = userItem.id === currentUserId;
              const isRoleBusy =
                busyState?.userId === userItem.id && busyState.action === 'role';
              const isStatusBusy =
                busyState?.userId === userItem.id &&
                busyState.action === 'status';

              return (
                <tr key={`${userItem.id}-${userItem.role}`}>
                  <td>
                    <div className="dash-user-name-cell">
                      <span>{userItem.full_name}</span>
                      {isSelf ? (
                        <span className="dash-comment-you">You</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="dash-user-email-cell">{userItem.email}</td>
                  <td>
                    <UserRoleControl
                      userItem={userItem}
                      isSelf={isSelf}
                      isRowBusy={isRoleBusy}
                      isAnyBusy={isAnyBusy}
                      onRoleChange={onRoleChange}
                    />
                  </td>
                  <td>
                    <UserStatusBadge isActive={userItem.is_active} />
                  </td>
                  <td className="dash-cell-date">
                    {formatIncidentDate(userItem.created_at)}
                  </td>
                  <td>
                    <UserAccountAction
                      userItem={userItem}
                      isSelf={isSelf}
                      isRowBusy={isStatusBusy}
                      isAnyBusy={isAnyBusy}
                      onRequestDeactivate={onRequestDeactivate}
                      onActivate={onActivate}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="dash-mobile-list">
        {users.map((userItem) => {
          const isSelf = userItem.id === currentUserId;
          const isRoleBusy =
            busyState?.userId === userItem.id && busyState.action === 'role';
          const isStatusBusy =
            busyState?.userId === userItem.id && busyState.action === 'status';

          return (
            <article
              key={`${userItem.id}-${userItem.role}`}
              className="dash-mobile-card"
            >
              <div className="dash-mobile-card-top">
                <div className="dash-user-name-cell">
                  <span>{userItem.full_name}</span>
                  {isSelf ? (
                    <span className="dash-comment-you">You</span>
                  ) : null}
                </div>
                <UserStatusBadge isActive={userItem.is_active} />
              </div>

              <p className="dash-incident-desc">{userItem.email}</p>

              <dl className="dash-mobile-meta">
                <div>
                  <dt>Role</dt>
                  <dd>{getRoleMeta(userItem.role).label}</dd>
                </div>
                <div>
                  <dt>Registered</dt>
                  <dd>{formatIncidentDate(userItem.created_at)}</dd>
                </div>
              </dl>

              <div className="dash-mobile-user-controls">
                <UserRoleControl
                  userItem={userItem}
                  isSelf={isSelf}
                  isRowBusy={isRoleBusy}
                  isAnyBusy={isAnyBusy}
                  onRoleChange={onRoleChange}
                />
                <div>
                  <UserAccountAction
                    userItem={userItem}
                    isSelf={isSelf}
                    isRowBusy={isStatusBusy}
                    isAnyBusy={isAnyBusy}
                    onRequestDeactivate={onRequestDeactivate}
                    onActivate={onActivate}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
