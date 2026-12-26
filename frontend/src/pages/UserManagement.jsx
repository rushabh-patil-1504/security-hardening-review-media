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

  const [processingUserId, setProcessingUserId] = useState(null);

  // Incrementing this triggers a refetch of the current page
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/api/admin/users", {
          params: {
            search,
            role,
            status,
            page,
            limit: 10,
          },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const data = response.data;

        if (!Array.isArray(data.users)) {
          throw new Error("INVALID_RESPONSE");
        }

        setUsers(data.users);

        const pagination = data.pagination || {};

        setTotalPages(
          Math.max(
            1,
            Number(pagination.totalPages) ||
              Math.ceil((Number(pagination.total) || 0) / 10)
          )
        );
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        if (!controller.signal.aborted) {
          if (err.response?.status === 401 || err.response?.status === 403) {
            setError("You are not authorized to access user management.");
          } else if (err.response?.status >= 500) {
            setError("Server error. Please try again later.");
          } else {
            setError("Unable to load users. Please try again.");
          }

          setUsers([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => controller.abort();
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
    if (processingUserId !== null) return;
    if (!newRole) return;

    const confirmed = window.confirm(
      `Are you sure you want to change this user's role to ${newRole}?`
    );

    if (!confirmed) return;

    setProcessingUserId(userId);

    try {
      setError("");
      setSuccess("");

      await api.patch(`/api/admin/users/${userId}/role`, {
        role: newRole,
      });

      setSuccess("User role updated successfully.");
      refetchUsers();
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        setError("You are not authorized to change user roles.");
      } else if (err.response?.status === 404) {
        setError("User not found.");
      } else if (err.response?.status >= 500) {
        setError("Server error. Please try again later.");
      } else {
        setError("Unable to update user role. Please try again.");
      }
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleStatusChange = async (selectedUser) => {
    if (processingUserId !== null) return;

    const newStatus = !selectedUser.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${selectedUser.name}'s account?`
    );

    if (!confirmed) return;

    setProcessingUserId(selectedUser.id);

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
    } finally {
      setProcessingUserId(null);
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
          <div className="user-message error-message" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="user-message success-message" role="status">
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
                          disabled={
                            isCurrentUser || processingUserId !== null
                          }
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
                          disabled={
                            isCurrentUser || processingUserId !== null
                          }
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