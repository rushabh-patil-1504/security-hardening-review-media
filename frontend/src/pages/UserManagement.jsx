import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/useAuth";

function UserManagement() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Incrementing this triggers a refetch of the current page
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let ignore = false;

    const loadUsers = async () => {
      try {
        const response = await api.get("/api/admin/users", {
          params: {
            search,
            role,
            status,
            page,
            limit: 10,
          },
        });

        if (ignore) return;

        const data = response.data;

        setUsers(data.users || []);
        setError("");

        const pagination = data.pagination || {};

        setTotalPages(
          Number(pagination.totalPages) ||
          Math.max(1, Math.ceil((Number(pagination.total) || 0) / 10))
        );
      } catch (err) {
        if (ignore) return;

        console.error("User fetch error:", err);

        setError(
          err.response?.data?.message ||
          "યુઝર્સ લોડ કરવામાં સમસ્યા આવી."
        );
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      ignore = true;
    };
  }, [search, role, status, page, refreshKey]);

  const refetchUsers = () => {
    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  };

  const changePage = (updater) => {
    setLoading(true);
    setPage(updater);
  };

  const handleRoleChange = async (userId, newRole) => {
    if (!newRole) return;

    const confirmed = window.confirm(
      `Are you sure you want to change this user's role to ${newRole}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.patch(`/api/admin/users/${userId}/role`, {
        role: newRole,
      });

      setSuccess("User role updated successfully.");
      refetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update user role."
      );
    }
  };

  const handleStatusChange = async (selectedUser) => {
    const newStatus = !selectedUser.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${selectedUser.name}'s account?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.patch(
        `/api/admin/users/${selectedUser.id}/status`,
        { is_active: newStatus }
      );

      setSuccess(
        `User account ${
          newStatus ? "activated" : "deactivated"
        } successfully.`
      );

      refetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update user status."
      );
    }
  };

  return (
    <div className="user-management-page">
      <div className="container">

        <div className="user-management-header">
          <div>
            <span className="admin-label">
              ADMIN CONTROL PANEL
            </span>

            <h1>User Management</h1>

            <p>
              Manage registered users, roles and account status.
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="user-filter-panel">

          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => {
              setLoading(true);
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <select
            value={role}
            onChange={(e) => {
              setLoading(true);
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="reader">Reader</option>
            <option value="journalist">Journalist</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setLoading(true);
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

        </div>

        {error && (
          <div className="user-message error-message">
            {error}
          </div>
        )}

        {success && (
          <div className="user-message success-message">
            {success}
          </div>
        )}

        {/* Users Table */}
        <div className="users-table-container">

          {loading ? (
            <div className="user-loading">
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <div className="user-loading">
              No users found.
            </div>
          ) : (

            <table className="users-table">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Change Role</th>
                  <th>Account Action</th>
                </tr>
              </thead>

              <tbody>
                {users.map((item) => {
                  const isCurrentUser =
                    Number(item.id) === Number(currentUser?.id);

                  return (
                    <tr key={item.id}>

                      <td>#{item.id}</td>

                      <td className="user-name">
                        {item.name}
                        {isCurrentUser && (
                          <span className="you-badge">You</span>
                        )}
                      </td>

                      <td>{item.email}</td>

                      <td>
                        <span
                          className={`role-badge ${item.role}`}
                        >
                          {item.role}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status-badge ${
                            item.is_active ? "active" : "inactive"
                          }`}
                        >
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <select
                          className="role-select"
                          value={item.role}
                          disabled={isCurrentUser}
                          onChange={(e) =>
                            handleRoleChange(
                              item.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="reader">Reader</option>
                          <option value="journalist">Journalist</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td>
                        <button
                          className={`user-action-btn ${
                            item.is_active
                              ? "deactivate-btn"
                              : "activate-btn"
                          }`}
                          disabled={isCurrentUser}
                          onClick={() => handleStatusChange(item)}
                        >
                          {item.is_active
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </table>
          )}

        </div>

        {/* Pagination */}
        <div className="user-pagination">

          <button
            disabled={page <= 1 || loading}
            onClick={() => changePage((previous) => previous - 1)}
          >
            ← Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages || loading}
            onClick={() => changePage((previous) => previous + 1)}
          >
            Next →
          </button>

        </div>

      </div>
    </div>
  );
}

export default UserManagement;