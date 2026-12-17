import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiShoppingCart, FiSearch, FiEye, FiDownload, FiClock } from 'react-icons/fi';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton/RefreshButton';
import SearchBox from '../../common/SearchBox/SearchBox';
import Pagination from '../../common/Pagination/Pagination';
import './Orders.css';

const getCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const nameEQ = `${name}=`;
  const segments = document.cookie.split(';');
  for (let segment of segments) {
    while (segment.charAt(0) === ' ') segment = segment.substring(1);
    if (segment.indexOf(nameEQ) === 0) return segment.substring(nameEQ.length);
  }
  return null;
};

const Orders = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [currentPage, setCurrentPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const pageParam = parseInt(query.get('page'), 10);
    return Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  });
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const limitParam = parseInt(query.get('limit'), 10);
    if (Number.isFinite(limitParam) && limitParam > 0) return limitParam;
    const cookieValue = getCookie('ordersItemsPerPage');
    const cookieNumber = parseInt(cookieValue, 10);
    return Number.isFinite(cookieNumber) && cookieNumber > 0 ? cookieNumber : 10;
  });
  const [totalOrders, setTotalOrders] = useState(0);
  
  // Sample order data - in real app this would come from API
  useEffect(() => {
    const sampleOrders = [
      {
        id: 1,
        orderNumber: 'ORD-2025-001',
        date: '2025-01-15',
        status: 'completed',
        total: 49.99,
        items: [
          { name: 'Premium Plan', quantity: 1, price: 49.99 }
        ],
        customer: 'test@example.com'
      },
      {
        id: 2,
        orderNumber: 'ORD-2025-002',
        date: '2025-01-14',
        status: 'pending',
        total: 29.99,
        items: [
          { name: 'Pro Features', quantity: 1, price: 29.99 }
        ],
        customer: 'user@example.com'
      },
      {
        id: 3,
        orderNumber: 'ORD-2025-003',
        date: '2025-01-13',
        status: 'cancelled',
        total: 9.99,
        items: [
          { name: 'Basic Plan', quantity: 1, price: 9.99 }
        ],
        customer: 'customer@example.com'
      },
      {
        id: 4,
        orderNumber: 'ORD-2025-004',
        date: '2025-01-12',
        status: 'completed',
        total: 99.99,
        items: [
          { name: 'Enterprise Plan', quantity: 1, price: 99.99 }
        ],
        customer: 'enterprise@example.com'
      }
    ];

    setOrders(sampleOrders);
    setTotalOrders(sampleOrders.length);
    setLoading(false);
  }, []);

  const handleRefresh = async () => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    return true;
  };

  const handleSearch = () => {
    setAppliedSearchTerm(searchTerm.trim());
    setCurrentPage(1);
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setAppliedSearchTerm('');
    setCurrentPage(1);
  };

  // Sync URL params with state
  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const updateParam = (key, value, defaultValue = '') => {
      if (value && String(value) !== defaultValue) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    };

    updateParam('page', currentPage > 1 ? currentPage : '', '');
    updateParam('limit', itemsPerPage !== 10 ? itemsPerPage : '', '');
    updateParam('search', appliedSearchTerm);

    const newSearch = params.toString();
    const currentSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;

    if (newSearch !== currentSearch) {
      navigate({ pathname: location.pathname, search: newSearch ? `?${newSearch}` : '' }, { replace: true });
    }
  }, [currentPage, itemsPerPage, appliedSearchTerm, location.pathname, location.search, navigate]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      completed: { class: 'status-completed', text: 'Completed' },
      pending: { class: 'status-pending', text: 'Pending' },
      cancelled: { class: 'status-cancelled', text: 'Cancelled' },
      refunded: { class: 'status-refunded', text: 'Refunded' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    return <span className={`status-badge ${config.class}`}>{config.text}</span>;
  };

  const filteredOrders = orders.filter(order =>
    appliedSearchTerm === '' ||
    order.orderNumber.toLowerCase().includes(appliedSearchTerm.toLowerCase()) ||
    order.customer.toLowerCase().includes(appliedSearchTerm.toLowerCase())
  );

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="orders">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader
          icon={FiShoppingCart}
          title="Order History"
          subtitle="View and manage all your orders and purchases"
        >
          <div className="orders-header-actions">
            <SearchBox
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onSearch={handleSearch}
              onClear={handleClearSearch}
              onKeyPress={handleSearchKeyPress}
              size="medium"
            />

            <RefreshButton
              onRefresh={handleRefresh}
              size={16}
              showLabel={true}
              label="Refresh"
              title="Refresh orders"
            />
          </div>
        </TabHeader>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="orders-content"
      >
        <div className="orders-summary">
          <div className="summary-card">
            <div className="summary-icon">
              <FiShoppingCart />
            </div>
            <div className="summary-content">
              <h3>Total Orders</h3>
              <div className="summary-value">{totalOrders}</div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-icon">
              <FiEye />
            </div>
            <div className="summary-content">
              <h3>Completed</h3>
              <div className="summary-value">{orders.filter(o => o.status === 'completed').length}</div>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-icon">
              <FiClock />
            </div>
            <div className="summary-content">
              <h3>Pending</h3>
              <div className="summary-value">{orders.filter(o => o.status === 'pending').length}</div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading orders...</p>
          </div>
        ) : (
          <div className="orders-table-container">
            <div className="results-header">
              <span className="results-count">
                {appliedSearchTerm ? `Search results: ${filteredOrders.length} orders` : `${totalOrders} orders`}
              </span>
            </div>

            <div className="orders-table">
              <table>
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="order-number">{order.orderNumber}</td>
                      <td>{new Date(order.date).toLocaleDateString()}</td>
                      <td>{order.customer}</td>
                      <td>
                        <div className="order-items">
                          {order.items.map((item, index) => (
                            <div key={index} className="order-item">
                              <span className="item-name">{item.name}</span>
                              <span className="item-quantity">×{item.quantity}</span>
                              <span className="item-price">${item.price}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="order-total">${order.total}</td>
                      <td>{getStatusBadge(order.status)}</td>
                      <td>
                        <div className="order-actions">
                          <button className="btn-view" title="View Details">
                            <FiEye size={16} />
                          </button>
                          <button className="btn-download" title="Download Invoice">
                            <FiDownload size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalOrders > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(filteredOrders.length / itemsPerPage)}
                totalItems={filteredOrders.length}
                itemsPerPage={itemsPerPage}
                onPageChange={handlePageChange}
                onItemsPerPageChange={handleItemsPerPageChange}
                cookieKey="ordersItemsPerPage"
              />
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Orders;
