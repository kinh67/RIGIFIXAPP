import { useEffect, useMemo, useState } from 'react';
import {
  apiConfigured,
  apiRequest,
  getApiSetupMessage,
  getSavedLoginEmail,
  getStoredToken,
  setApiToken,
  setSavedLoginEmail,
} from './src/lib/api';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LoginScreen from './LoginScreen';
import RegisterScreen from './RegisterScreen';

const COLORS = {
  ink: '#12231F',
  muted: '#71817B',
  green: '#176B52',
  greenDark: '#104B3B',
  mint: '#E8F4EE',
  paper: '#F6F8F5',
  white: '#FFFFFF',
  line: '#E6EBE6',
  orange: '#F0A44B',
  red: '#C95243',
};

const SERVICES = [
  { name: 'Screen repair', icon: '▣', group: 'Phones', detail: 'Cracked or unresponsive screens' },
  { name: 'Phone unlocking', icon: '⌑', group: 'Phones', detail: 'Unlocking and network support' },
  { name: 'Flashing & software', icon: '↻', group: 'Phones', detail: 'Software fixes and firmware' },
  { name: 'Water damage', icon: '◉', group: 'Phones', detail: 'Inspection and liquid damage repair' },
  { name: 'Battery replacement', icon: '▰', group: 'Phones', detail: 'Battery, charging and power issues' },
  { name: 'Computer repair', icon: '▤', group: 'Computers', detail: 'Laptop and desktop diagnostics' },
  { name: 'Networking', icon: '⌁', group: 'Networking', detail: 'Wi-Fi, routers and network setup' },
  { name: 'Other repair', icon: '+', group: 'Other', detail: 'Tell us what needs fixing' },
];

const STATUSES = [
  { name: 'Request received', note: 'Your request is in the queue.' },
  { name: 'Diagnosing', note: 'A technician is checking your device.' },
  { name: 'In repair', note: 'Work is underway on your repair.' },
  { name: 'Ready for pickup', note: 'Your repair is complete and ready.' },
  { name: 'Completed', note: 'Your device has been returned.' },
];

function ActionButton({ label, onPress, secondary = false, compact = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.actionButton,
        secondary && styles.actionButtonSecondary,
        compact && styles.actionButtonCompact,
      ]}
    >
      <Text style={[styles.actionButtonText, secondary && styles.actionButtonTextSecondary]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ServiceCard({ service, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.serviceCard}>
      <View style={styles.serviceIcon}>
        <Text style={styles.serviceIconText}>{service.icon}</Text>
      </View>
      <Text style={styles.serviceName}>{service.name}</Text>
      <Text style={styles.serviceDetail}>{service.detail}</Text>
      <Text style={styles.serviceArrow}>↗</Text>
    </Pressable>
  );
}

function BookingModal({ initialCustomer, initialPhone, visible, initialService, onClose, onSubmit }) {
  const [service, setService] = useState(initialService || '');
  const [device, setDevice] = useState('');
  const [issue, setIssue] = useState('');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setService(initialService || '');
      setCustomer(initialCustomer || '');
      setPhone(initialPhone || '');
      setError('');
    }
  }, [initialCustomer, initialPhone, initialService, visible]);

  async function submit() {
    if (submitting) return;
    if (!issue.trim()) {
      setError('Please describe the condition of the device so our repair team can assess it.');
      return;
    }
    if (!service || !device.trim() || !customer.trim() || !phone.trim()) {
      setError('Please complete each field before sending your request.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        service,
        device: device.trim(),
        issue: issue.trim(),
        customer: customer.trim(),
        phone: phone.trim(),
      });
      setDevice('');
      setIssue('');
      setCustomer('');
      setPhone('');
    } catch (submitError) {
      setError(submitError.message || 'Unable to send your repair request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
      <SafeAreaView style={styles.modalSafe}>
        <View style={styles.modalHeader}>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.backButton}>
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>
          <Text style={styles.modalTitle}>Request a repair</Text>
          <View style={styles.headerSpacer} />
        </View>
        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.formIntro}>
            Tell us what condition your device is in so our repair team can assess the work needed.
          </Text>
          <Text style={styles.fieldLabel}>SERVICE</Text>
          <View style={styles.serviceChoices}>
            {SERVICES.map((item) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: service === item.name }}
                key={item.name}
                onPress={() => setService(item.name)}
                style={[styles.choiceChip, service === item.name && styles.choiceChipSelected]}
              >
                <Text style={[styles.choiceText, service === item.name && styles.choiceTextSelected]}>
                  {item.name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.fieldLabel}>DEVICE</Text>
          <TextInput
            accessibilityLabel="Device make and model"
            onChangeText={setDevice}
            placeholder="e.g. iPhone 13, HP laptop"
            placeholderTextColor="#9AA59F"
            style={styles.input}
            value={device}
          />
          <Text style={styles.fieldLabel}>DEVICE CONDITION (REQUIRED)</Text>
          <TextInput
            accessibilityLabel="Describe the condition of the device to be repaired"
            accessibilityHint="Include symptoms, visible damage, when it started, and any troubleshooting tried."
            multiline
            onChangeText={setIssue}
            placeholder="Describe the symptoms, visible damage, when the problem started, and any steps already tried."
            placeholderTextColor="#9AA59F"
            style={[styles.input, styles.multilineInput]}
            textAlignVertical="top"
            value={issue}
          />
          <Text style={styles.fieldLabel}>YOUR NAME</Text>
          <TextInput
            accessibilityLabel="Your name"
            onChangeText={setCustomer}
            placeholder="Name"
            placeholderTextColor="#9AA59F"
            style={styles.input}
            value={customer}
          />
          <Text style={styles.fieldLabel}>PHONE NUMBER</Text>
          <TextInput
            accessibilityLabel="Phone number"
            keyboardType="phone-pad"
            onChangeText={setPhone}
            placeholder="Best number to reach you"
            placeholderTextColor="#9AA59F"
            style={styles.input}
            value={phone}
          />
          {error ? <Text style={styles.formError}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            disabled={submitting}
            onPress={submit}
            style={[styles.actionButton, submitting && styles.disabledActionButton]}
          >
            <Text style={styles.actionButtonText}>
              {submitting ? 'Sending request…' : 'Send repair request  →'}
            </Text>
          </Pressable>
          <Text style={styles.formFootnote}>We’ll use your number to share updates about this repair.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

export default function App() {
  const [authScreen, setAuthScreen] = useState('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [lastLoginEmail, setLastLoginEmail] = useState('');
  const [tab, setTab] = useState('Home');
  const [filter, setFilter] = useState('All');
  const [bookings, setBookings] = useState([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [feedbackSubmittingId, setFeedbackSubmittingId] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [services, setServices] = useState(SERVICES);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedService, setSelectedService] = useState('');
  const [notice, setNotice] = useState('');
  const isAdmin = currentUser?.role === 'admin';

  const categories = ['All', 'Phones', 'Computers', 'Networking', 'Other'];
  const visibleServices = useMemo(
    () => (filter === 'All' ? services : services.filter((service) => service.group === filter)),
    [filter, services],
  );
  const adminOverview = useMemo(() => ({
    totalRepairs: bookings.length,
    newRequests: bookings.filter((booking) => booking.status === 0).length,
    inProgress: bookings.filter((booking) => booking.status === 1 || booking.status === 2).length,
    readyForPickup: bookings.filter((booking) => booking.status === 3).length,
    unreadNotifications: notifications.filter((item) => !item.read_at).length,
  }), [bookings, notifications]);

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(''), 3500);
  }

  async function loadRepairData() {
    if (!currentUser) return;
    const customersRequest = isAdmin
      ? apiRequest('admin/customers')
      : Promise.resolve({ customers: [] });
    const [{ repairs }, { notifications }, { customers: customerList }] = await Promise.all([
      apiRequest('repairs'),
      apiRequest('notifications'),
      customersRequest,
    ]);

    const statusIndexes = {
      request_received: 0,
      diagnosing: 1,
      in_repair: 2,
      ready_for_pickup: 3,
      completed: 4,
    };
    setBookings(
      repairs.map((repair) => ({
        ...repair,
        status: statusIndexes[repair.status] ?? 0,
      })),
    );
    setCustomers(customerList);
    setNotifications(notifications);
  }

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const savedEmail = await getSavedLoginEmail();
        if (active && savedEmail) setLastLoginEmail(savedEmail);
      } catch (error) {
        if (active) showNotice(`Could not load your saved login email: ${error.message}`);
      }

      if (!apiConfigured) {
        setAuthError(getApiSetupMessage());
        setAuthLoading(false);
        return;
      }

      try {
        const token = await getStoredToken();
        if (!token) {
          setAuthScreen('login');
          return;
        }
        await setApiToken(token);
        const { user } = await apiRequest('auth/me');
        if (active) {
          setCurrentUser(user);
          setAuthError('');
          setAuthScreen(null);
        }
      } catch (error) {
        if (error.status === 401) {
          await setApiToken(null);
        }
        if (active) {
          setAuthError(error.message);
          setAuthScreen('login');
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  async function rememberLoginEmail(email) {
    setLastLoginEmail(email);
    try {
      await setSavedLoginEmail(email);
    } catch (error) {
      showNotice(`Could not save your email for next time: ${error.message}`);
    }
  }

  useEffect(() => {
    if (!apiConfigured) {
      return undefined;
    }

    let active = true;
    apiRequest('services')
      .then(({ services: data }) => {
        if (!active) return;
        setServices(
          data.map((service) => ({
            id: service.id,
            name: service.name,
            group: service.category,
            icon: service.icon,
            detail: service.description,
          })),
        );
      })
      .catch((error) => {
        if (active) showNotice(`Could not load services: ${error.message}`);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentUser?.id) return undefined;
    let active = true;
    const refresh = async () => {
      try {
        await loadRepairData();
      } catch (error) {
        if (error.status === 401) {
          try {
            await setApiToken(null);
          } catch (storageError) {
            if (active) showNotice(`Could not clear the expired session: ${storageError.message}`);
          }
          if (active) {
            setCurrentUser(null);
            setBookings([]);
            setCustomers([]);
            setNotifications([]);
            setAuthError('Your session has expired. Please sign in again.');
            setAuthScreen('login');
          }
        } else if (active) {
          showNotice(`Could not load repair data: ${error.message}`);
        }
      }
    };
    void refresh();
    const interval = setInterval(refresh, 15000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id || tab !== 'Updates') return;
    const readAt = new Date().toISOString();
    apiRequest('notifications/read', { method: 'POST' })
      .then(() => {
        setNotifications((items) =>
          items.map((item) => (item.read_at ? item : { ...item, read_at: readAt })),
        );
      })
      .catch((error) => showNotice(`Could not mark notifications as read: ${error.message}`));
  }, [currentUser?.id, tab]);

  async function signIn(email, password) {
    const result = await apiRequest('auth/login', { method: 'POST', body: { email, password } });
    await setApiToken(result.token);
    await rememberLoginEmail(result.user.email);
    setCurrentUser(result.user);
    setAuthError('');
    setAuthScreen(null);
  }

  async function registerAccount({ name, email, phone, password }) {
    const result = await apiRequest('auth/register', {
      method: 'POST',
      body: { name, email, phone, password },
    });
    setCurrentUser(null);
    setAuthError('');
    setAuthScreen('login');
    showNotice('Account created. Please sign in to continue.');
    await rememberLoginEmail(result.user.email);
  }

  async function resetPassword(email) {
    await apiRequest('auth/reset-password', { method: 'POST', body: { email } });
  }

  async function signOut() {
    try {
      await apiRequest('auth/logout', { method: 'POST' });
    } catch (error) {
      showNotice(`Could not revoke the server session: ${error.message}`);
    } finally {
      await setApiToken(null);
      setCurrentUser(null);
      setBookings([]);
      setNotifications([]);
      setTab('Home');
      setAuthScreen('login');
    }
  }

  function openBooking(service = '') {
    setSelectedService(service);
    setBookingOpen(true);
  }

  async function submitBooking(details) {
    if (!currentUser) {
      setBookingOpen(false);
      setAuthScreen('login');
      showNotice('Sign in to save a repair request to your account.');
      return;
    }

    await apiRequest('repairs', {
      method: 'POST',
      body: details,
    });
    setBookingOpen(false);
    setTab('Repairs');
    showNotice('Repair request sent');
    try {
      await loadRepairData();
    } catch (refreshError) {
      showNotice(`Request saved, but repair data could not refresh: ${refreshError.message}`);
    }
  }

  async function advanceBooking(id) {
    if (!isAdmin) {
      showNotice('Only an authorized admin can update repair status.');
      return;
    }
    const booking = bookings.find((item) => item.id === id);
    if (!booking || booking.status >= STATUSES.length - 1) return;
    const nextStatus = booking.status + 1;
    const statusKeys = ['request_received', 'diagnosing', 'in_repair', 'ready_for_pickup', 'completed'];
    const nextLabel = STATUSES[nextStatus].name;
    try {
      await apiRequest('repairs/status', {
        method: 'POST',
        body: { id, status: statusKeys[nextStatus] },
      });
    } catch (error) {
      showNotice(`Could not update repair status: ${error.message}`);
      return;
    }
    showNotice(`Customer notified: ${nextLabel}`);
    try {
      await loadRepairData();
    } catch (refreshError) {
      showNotice(`Status updated, but repair data could not refresh: ${refreshError.message}`);
    }
  }

  async function sendRepairFeedback(id) {
    if (!isAdmin) return;
    const feedback = (feedbackDrafts[id] || '').trim();
    if (!feedback) {
      showNotice('Write feedback before sending it to the customer.');
      return;
    }

    setFeedbackSubmittingId(id);
    try {
      await apiRequest('repairs/feedback', {
        method: 'POST',
        body: { id, feedback },
      });
      setFeedbackDrafts((drafts) => ({ ...drafts, [id]: '' }));
      showNotice('Feedback sent to the customer.');
      try {
        await loadRepairData();
      } catch (refreshError) {
        showNotice(`Feedback sent, but repair data could not refresh: ${refreshError.message}`);
      }
    } catch (error) {
      showNotice(`Could not send feedback: ${error.message}`);
    } finally {
      setFeedbackSubmittingId(null);
    }
  }

  function renderHome() {
    return (
      <>
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.eyebrow}>RIGIFIX SERVICE CENTER</Text>
              <Text style={styles.heroTitle}>Let’s get it{'\n'}working again.</Text>
            </View>
            <View style={styles.heroMark}><Text style={styles.heroMarkText}>R</Text></View>
          </View>
          <Text style={styles.heroCopy}>Reliable repairs for your phone, computer and network.</Text>
          <ActionButton label="Book a repair  →" onPress={() => openBooking()} />
          <View style={styles.heroFoot}>
            <Text style={styles.heroFootText}>PHONE</Text>
            <View style={styles.heroFootDot} />
            <Text style={styles.heroFootText}>COMPUTER</Text>
            <View style={styles.heroFootDot} />
            <Text style={styles.heroFootText}>NETWORK</Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>HOW CAN WE HELP?</Text>
            <Text style={styles.sectionTitle}>Our services</Text>
          </View>
          <Text style={styles.sectionCount}>{String(services.length).padStart(2, '0')} SERVICES</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {categories.map((category) => (
            <Pressable
              accessibilityRole="button"
              key={category}
              onPress={() => setFilter(category)}
              style={[styles.filterChip, filter === category && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, filter === category && styles.filterTextActive]}>
                {category}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.serviceGrid}>
          {visibleServices.map((service) => (
            <ServiceCard
              key={service.name}
              onPress={() => openBooking(service.name)}
              service={service}
            />
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={() => setTab('Repairs')} style={styles.trackBanner}>
          <View style={styles.trackBannerIcon}><Text style={styles.trackBannerIconText}>↗</Text></View>
          <View style={styles.trackBannerCopy}>
            <Text style={styles.trackBannerTitle}>Already booked with us?</Text>
            <Text style={styles.trackBannerSubtitle}>Check your repair progress and updates.</Text>
          </View>
          <Text style={styles.trackBannerArrow}>›</Text>
        </Pressable>
      </>
    );
  }

  function renderAdminDashboard() {
    const metrics = [
      { label: 'TOTAL REPAIRS', value: adminOverview.totalRepairs, status: 'All requests' },
      { label: 'NEW REQUESTS', value: adminOverview.newRequests, status: 'Awaiting review' },
      { label: 'IN PROGRESS', value: adminOverview.inProgress, status: 'Diagnosis or repair' },
      { label: 'READY FOR PICKUP', value: adminOverview.readyForPickup, status: 'Customer collection' },
    ];
    const latestRepairs = [...bookings]
      .sort((first, second) => new Date(second.created_at) - new Date(first.created_at))
      .slice(0, 3);

    return (
      <>
        <View style={styles.adminWelcome}>
          <View style={styles.adminWelcomeTop}>
            <Text style={styles.adminWelcomeEyebrow}>RIGIFIX OPERATIONS</Text>
            <View style={styles.adminWelcomeBadge}>
              <Text style={styles.adminWelcomeBadgeText}>ADMIN</Text>
            </View>
          </View>
          <Text style={styles.adminWelcomeTitle}>Dashboard</Text>
          <Text style={styles.adminWelcomeCopy}>
            Welcome, {currentUser?.name || 'Admin'}. Manage repairs and customer activity from here.
          </Text>
          <View style={styles.adminWelcomeFooter}>
            <Text style={styles.adminWelcomeFooterText}>{adminOverview.unreadNotifications} unread updates</Text>
            <Text style={styles.adminWelcomeFooterDot}>·</Text>
            <Text style={styles.adminWelcomeFooterText}>{customers.length} customers</Text>
          </View>
        </View>

        <View style={styles.adminSectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>WORKSHOP SNAPSHOT</Text>
            <Text style={styles.adminSectionTitle}>Repair overview</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => setTab('Repairs')} hitSlop={8}>
            <Text style={styles.adminSectionLink}>All repairs  →</Text>
          </Pressable>
        </View>
        <View style={styles.adminStatsGrid}>
          {metrics.map((metric) => (
            <Pressable
              accessibilityRole="button"
              key={metric.label}
              onPress={() => setTab('Repairs')}
              style={styles.adminStatCard}
            >
              <Text style={styles.adminStatValue}>{metric.value}</Text>
              <Text style={styles.adminStatLabel}>{metric.label}</Text>
              <Text style={styles.adminStatStatus}>{metric.status}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.adminSectionHeading}>
          <View>
            <Text style={styles.sectionEyebrow}>LATEST ACTIVITY</Text>
            <Text style={styles.adminSectionTitle}>Recent requests</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => setTab('Customers')} hitSlop={8}>
            <Text style={styles.adminSectionLink}>Customers  →</Text>
          </Pressable>
        </View>
        {latestRepairs.length ? latestRepairs.map((booking) => (
          <Pressable
            accessibilityRole="button"
            key={booking.id}
            onPress={() => setTab('Repairs')}
            style={styles.adminRequestCard}
          >
            <View style={styles.adminRequestTop}>
              <Text style={styles.adminRequestTicket}>{booking.ticket || `#${booking.id}`}</Text>
              <Text style={styles.adminRequestDate}>{booking.created}</Text>
            </View>
            <Text style={styles.adminRequestService}>{booking.service}</Text>
            <Text style={styles.adminRequestCustomer}>{booking.customer_name} · {booking.device}</Text>
            <Text numberOfLines={2} style={styles.adminRequestIssue}>{booking.issue}</Text>
            <View style={styles.adminRequestStatus}>
              <View style={styles.statusDot} />
              <Text style={styles.adminRequestStatusText}>{STATUSES[booking.status]?.name || 'Request received'}</Text>
            </View>
          </Pressable>
        )) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>▤</Text></View>
            <Text style={styles.emptyTitle}>No repair requests yet</Text>
            <Text style={styles.emptyCopy}>New customer requests will appear in this dashboard.</Text>
          </View>
        )}

        <View style={styles.adminQuickActions}>
          <Pressable accessibilityRole="button" onPress={() => setTab('Repairs')} style={styles.adminQuickAction}>
            <Text style={styles.adminQuickActionIcon}>▤</Text>
            <Text style={styles.adminQuickActionTitle}>Manage repairs</Text>
            <Text style={styles.adminQuickActionCopy}>Review requests and update status</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setTab('Customers')} style={styles.adminQuickAction}>
            <Text style={styles.adminQuickActionIcon}>♙</Text>
            <Text style={styles.adminQuickActionTitle}>Customer directory</Text>
            <Text style={styles.adminQuickActionCopy}>View registered customer details</Text>
          </Pressable>
        </View>
      </>
    );
  }

  function renderRepairs() {
    return (
      <>
        <View style={styles.pageIntro}>
          <Text style={styles.sectionEyebrow}>YOUR SERVICE DESK</Text>
          <Text style={styles.pageTitle}>Repairs & updates</Text>
          <Text style={styles.pageSubtitle}>Follow every step, from request to ready.</Text>
        </View>
        {bookings.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>⌕</Text></View>
            <Text style={styles.emptyTitle}>Nothing in the workshop yet</Text>
            <Text style={styles.emptyCopy}>Your repair requests and technician updates will show up here.</Text>
            <ActionButton label="Request a repair  →" onPress={() => openBooking()} />
          </View>
        ) : (
          bookings.map((booking) => (
            <View key={booking.id} style={styles.bookingCard}>
              <View style={styles.bookingTop}>
                <View style={styles.bookingTag}><Text style={styles.bookingTagText}>{booking.ticket || booking.id}</Text></View>
                <Text style={styles.bookingDate}>{booking.created}</Text>
              </View>
              <Text style={styles.bookingService}>{booking.service}</Text>
              <Text style={styles.bookingDevice}>{booking.device}</Text>
              <View style={styles.issueDescriptionCard}>
                <Text style={styles.issueDescriptionLabel}>DEVICE ISSUE</Text>
                <Text style={styles.issueDescription}>{booking.issue}</Text>
              </View>
              {booking.admin_note ? (
                <View style={styles.customerFeedbackCard}>
                  <Text style={styles.customerFeedbackLabel}>
                    {isAdmin ? 'LAST FEEDBACK SENT' : 'FEEDBACK FROM RIGIFIX'}
                  </Text>
                  <Text style={styles.customerFeedbackText}>{booking.admin_note}</Text>
                </View>
              ) : null}
              {isAdmin ? (
                <View style={styles.adminFeedbackForm}>
                  <Text style={styles.adminFeedbackLabel}>REPLY TO CUSTOMER</Text>
                  <TextInput
                    accessibilityLabel={`Feedback for repair ${booking.ticket || booking.id}`}
                    maxLength={2000}
                    multiline
                    onChangeText={(value) => setFeedbackDrafts((drafts) => ({
                      ...drafts,
                      [booking.id]: value,
                    }))}
                    placeholder="Share findings, repair guidance, or next steps."
                    placeholderTextColor="#9AA59F"
                    style={styles.adminFeedbackInput}
                    textAlignVertical="top"
                    value={feedbackDrafts[booking.id] || ''}
                  />
                  <View style={styles.feedbackFormFooter}>
                    <Text style={styles.feedbackCharacterCount}>
                      {(feedbackDrafts[booking.id] || '').length}/2000
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      disabled={feedbackSubmittingId === booking.id}
                      onPress={() => sendRepairFeedback(booking.id)}
                      style={[
                        styles.feedbackSubmitButton,
                        feedbackSubmittingId === booking.id && styles.feedbackSubmitButtonDisabled,
                      ]}
                    >
                      <Text style={styles.feedbackSubmitText}>
                        {feedbackSubmittingId === booking.id ? 'Sending…' : 'Send feedback'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
              <View style={styles.statusLine}>
                <View style={styles.statusDot} />
                <Text style={styles.statusLabel}>{STATUSES[booking.status].name}</Text>
              </View>
              <Text style={styles.statusNote}>{STATUSES[booking.status].note}</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${((booking.status + 1) / STATUSES.length) * 100}%` }]} />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>RECEIVED</Text>
                <Text style={styles.progressLabel}>COMPLETED</Text>
              </View>
              {booking.history?.length ? (
                <View style={styles.historyList}>
                  {booking.history.map((entry) => {
                    const historyStatus = STATUSES[{
                      request_received: 0,
                      diagnosing: 1,
                      in_repair: 2,
                      ready_for_pickup: 3,
                      completed: 4,
                    }[entry.new_status] ?? 0];
                    return (
                      <View key={entry.id} style={styles.historyRow}>
                        <View style={styles.historyDot} />
                        <View style={styles.historyCopy}>
                          <Text style={styles.historyTitle}>{historyStatus.name}</Text>
                          <Text style={styles.historyDate}>{new Date(entry.created_at).toLocaleString()}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}
              {isAdmin && booking.status < STATUSES.length - 1 ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={!isAdmin}
                  onPress={() => advanceBooking(booking.id)}
                  style={styles.adminAction}
                >
                  <Text style={styles.adminActionText}>
                    Admin: update to {STATUSES[booking.status + 1].name}  →
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
        {bookings.length > 0 ? (
          <ActionButton label="Request another repair  +" onPress={() => openBooking()} secondary />
        ) : null}
        <View style={styles.hintCard}>
          <Text style={styles.hintIcon}>i</Text>
          <Text style={styles.hintText}>You’ll see an update here whenever the repair status changes.</Text>
        </View>
      </>
    );
  }

  function renderUpdates() {
    return (
      <>
        <View style={styles.pageIntro}>
          <Text style={styles.sectionEyebrow}>STAY IN THE LOOP</Text>
          <Text style={styles.pageTitle}>Notifications</Text>
          <Text style={styles.pageSubtitle}>Messages about your repair requests.</Text>
        </View>
        {notifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>♧</Text></View>
            <Text style={styles.emptyTitle}>You’re all caught up</Text>
            <Text style={styles.emptyCopy}>Repair confirmations and status updates will appear here.</Text>
          </View>
        ) : (
          notifications.map((item) => (
            <View key={item.id} style={styles.notificationCard}>
              <View style={styles.notificationIcon}><Text style={styles.notificationIconText}>✓</Text></View>
              <View style={styles.notificationCopy}>
                <Text style={styles.notificationTitle}>{item.title}</Text>
                <Text style={styles.notificationMessage}>{item.message}</Text>
              </View>
              {!item.read_at ? <View style={styles.unreadDot} /> : null}
            </View>
          ))
        )}
      </>
    );
  }

  function renderCustomers() {
    return (
      <>
        <View style={styles.pageIntro}>
          <Text style={styles.sectionEyebrow}>ADMIN ONLY</Text>
          <Text style={styles.pageTitle}>Customers</Text>
          <Text style={styles.pageSubtitle}>Registered customer contact details.</Text>
        </View>
        {customers.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>♙</Text></View>
            <Text style={styles.emptyTitle}>No registered customers yet</Text>
            <Text style={styles.emptyCopy}>Customer contact details will appear here after they create an account.</Text>
          </View>
        ) : (
          customers.map((customer) => (
            <View key={customer.id} style={styles.customerCard}>
              <Text style={styles.customerName}>{customer.name}</Text>
              <Text style={styles.customerDetail}>{customer.email}</Text>
              <Text style={styles.customerDetail}>{customer.phone}</Text>
              <Text style={styles.customerMeta}>
                Registered {new Date(customer.created_at).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}
      </>
    );
  }

  function renderProfile() {
    return (
      <>
        <View style={styles.pageIntro}>
          <Text style={styles.sectionEyebrow}>THE RIGIFIX DIFFERENCE</Text>
          <Text style={styles.pageTitle}>{currentUser ? `Hello, ${currentUser.name}.` : 'Service, made simple.'}</Text>
          <Text style={styles.pageSubtitle}>
            {currentUser ? currentUser.email : 'A local team for the devices and connections you rely on.'}
          </Text>
        </View>
        <View style={styles.profileCard}>
          {[
            ['01', 'Skilled technicians', 'Experienced hands for phones, computers and networks.'],
            ['02', 'Updates you can follow', 'See your repair status change as work progresses.'],
            ['03', 'One place for everything', 'Create and follow your service requests in one app.'],
          ].map(([number, title, copy]) => (
            <View key={number} style={styles.featureRow}>
              <Text style={styles.featureNumber}>{number}</Text>
              <View style={styles.featureCopy}>
                <Text style={styles.featureTitle}>{title}</Text>
                <Text style={styles.featureText}>{copy}</Text>
              </View>
            </View>
          ))}
        </View>
        {isAdmin ? (
          <View style={styles.adminCard}>
            <View style={styles.adminCardTop}>
              <View>
                <Text style={styles.adminCardTitle}>Admin tools</Text>
                <Text style={styles.adminCardSubtitle}>Administrator account · manage service operations.</Text>
              </View>
              <View style={[styles.adminBadge, styles.adminBadgeActive]}>
                <Text style={[styles.adminBadgeText, styles.adminBadgeTextActive]}>ADMIN</Text>
              </View>
            </View>
            <Text style={styles.adminFootnote}>Use Repairs to update jobs and Customers to review contact details.</Text>
          </View>
        ) : null}
        {currentUser ? (
          <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOutButton}>
            <Text style={styles.signOutButtonText}>Sign out</Text>
          </Pressable>
        ) : null}
        <Text style={styles.versionText}>RIGIFIXAPP  ·  REPAIR WITH CONFIDENCE</Text>
      </>
    );
  }

  const tabs = [
    { name: 'Home', icon: isAdmin ? '▦' : '⌂' },
    { name: 'Repairs', icon: '▤' },
    ...(isAdmin ? [{ name: 'Customers', icon: '♙' }] : []),
    { name: 'Updates', icon: '◌' },
    { name: 'Profile', icon: '○' },
  ];

  if (authLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.paper} />
        <View style={styles.loadingScreen}>
          <Text style={styles.brandName}>RIGI<Text style={styles.brandNameAccent}>FIXAPP</Text></Text>
          <Text style={styles.loadingText}>Connecting to your account…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (authScreen === 'login') {
    return (
      <LoginScreen
        configurationMessage={authError || (!apiConfigured ? getApiSetupMessage() : '')}
        initialEmail={lastLoginEmail}
        initialMessage={notice}
        onLogin={signIn}
        onRegister={() => setAuthScreen('register')}
        onResetPassword={resetPassword}
      />
    );
  }

  if (authScreen === 'register') {
    return (
      <RegisterScreen
        onLogin={() => setAuthScreen('login')}
        onRegister={registerAccount}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.paper} />
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" onPress={() => setTab('Home')} style={styles.brand}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>R</Text></View>
          <Text style={styles.brandName}>RIGI<Text style={styles.brandNameAccent}>FIXAPP</Text></Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setTab('Updates')} style={styles.bellButton}>
          <Text style={styles.bellIcon}>♧</Text>
          {notifications.some((notification) => !notification.read_at) ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={styles.pageContent}
        key={tab}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'Home' ? (isAdmin ? renderAdminDashboard() : renderHome()) : null}
        {tab === 'Repairs' ? renderRepairs() : null}
        {tab === 'Customers' && isAdmin ? renderCustomers() : null}
        {tab === 'Updates' ? renderUpdates() : null}
        {tab === 'Profile' ? renderProfile() : null}
      </ScrollView>
      <View style={styles.tabBar}>
        {tabs.map((item) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: tab === item.name }}
            key={item.name}
            onPress={() => setTab(item.name)}
            style={styles.tabItem}
          >
            <View style={[styles.tabIconWrap, tab === item.name && styles.tabIconWrapActive]}>
              <Text style={[styles.tabIcon, tab === item.name && styles.tabIconActive]}>{item.icon}</Text>
              {item.name === 'Updates' && notifications.some((notification) => !notification.read_at) ? <View style={styles.tabDot} /> : null}
            </View>
            <Text style={[styles.tabLabel, tab === item.name && styles.tabLabelActive]}>
              {isAdmin && item.name === 'Home' ? 'Dashboard' : item.name}
            </Text>
          </Pressable>
        ))}
      </View>
      {notice ? (
        <View accessibilityLiveRegion="polite" style={styles.toast}>
          <Text style={styles.toastCheck}>✓</Text>
          <Text style={styles.toastText}>{notice}</Text>
        </View>
      ) : null}
      <BookingModal
        initialCustomer={currentUser?.name || ''}
        initialPhone={currentUser?.phone || ''}
        initialService={selectedService}
        onClose={() => setBookingOpen(false)}
        onSubmit={submitBooking}
        visible={bookingOpen}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.paper },
  
  topBar: {
    height: 62,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.paper,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: {
    width: 30, height: 30, borderRadius: 10, backgroundColor: COLORS.green,
    alignItems: 'center', justifyContent: 'center',
  },
  brandMarkText: { color: COLORS.white, fontSize: 17, fontWeight: '900' },
  brandName: { color: COLORS.ink, fontSize: 15, fontWeight: '900', letterSpacing: 1.1 },
  brandNameAccent: { color: COLORS.green },
  bellButton: {
    width: 40, height: 40, borderRadius: 14, borderWidth: 1, borderColor: COLORS.line,
    backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center',
  },
  bellIcon: { color: COLORS.ink, fontSize: 20 },
  bellDot: {
    position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4,
    backgroundColor: COLORS.orange, borderWidth: 1, borderColor: COLORS.white,
  },
  pageContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28 },
  hero: {
    borderRadius: 26, padding: 22, overflow: 'hidden', backgroundColor: COLORS.greenDark,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  eyebrow: { color: '#B5D9C6', fontSize: 9, fontWeight: '800', letterSpacing: 1.8 },
  heroTitle: { color: COLORS.white, fontSize: 34, fontWeight: '800', lineHeight: 39, marginTop: 13, letterSpacing: -1 },
  heroMark: {
    width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  heroMarkText: { color: '#D5EBDD', fontSize: 27, fontWeight: '900' },
  heroCopy: { color: '#D1E4D9', fontSize: 13, lineHeight: 20, marginTop: 12, marginBottom: 20, maxWidth: 260 },
  actionButton: {
    minHeight: 49, borderRadius: 14, backgroundColor: COLORS.orange,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18,
  },
  disabledActionButton: { opacity: 0.6 },
  actionButtonSecondary: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
  actionButtonCompact: { minHeight: 42, alignSelf: 'flex-start', marginTop: 17 },
  actionButtonText: { color: '#263328', fontSize: 13, fontWeight: '800' },
  actionButtonTextSecondary: { color: COLORS.green, fontWeight: '700' },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 21 },
  heroFootText: { color: '#B5D9C6', fontSize: 8, fontWeight: '800', letterSpacing: 0.8 },
  heroFootDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#86B69D' },
  sectionHeading: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    marginTop: 29, marginBottom: 14,
  },
  sectionEyebrow: { color: COLORS.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  sectionTitle: { color: COLORS.ink, fontSize: 22, fontWeight: '800', marginTop: 4, letterSpacing: -0.5 },
  sectionCount: { color: '#9AA69F', fontSize: 9, fontWeight: '800', letterSpacing: 0.7, marginBottom: 4 },
  filters: { gap: 8, paddingBottom: 15 },
  filterChip: {
    paddingHorizontal: 14, height: 34, borderRadius: 18, borderWidth: 1,
    borderColor: COLORS.line, backgroundColor: COLORS.white, justifyContent: 'center',
  },
  filterChipActive: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  filterText: { color: COLORS.muted, fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: COLORS.white },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 11 },
  serviceCard: {
    width: '48.4%', minHeight: 143, padding: 13, borderRadius: 18,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line,
  },
  serviceIcon: {
    width: 35, height: 35, borderRadius: 12, backgroundColor: COLORS.mint,
    justifyContent: 'center', alignItems: 'center',
  },
  serviceIconText: { color: COLORS.green, fontSize: 18, fontWeight: '700' },
  serviceName: { color: COLORS.ink, fontSize: 12, fontWeight: '800', marginTop: 11 },
  serviceDetail: { color: COLORS.muted, fontSize: 10, lineHeight: 15, marginTop: 4, paddingRight: 6 },
  serviceArrow: { position: 'absolute', right: 12, top: 12, color: '#A8B5AC', fontSize: 14 },
  trackBanner: {
    marginTop: 19, minHeight: 78, paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 17, backgroundColor: '#EAF2EC', flexDirection: 'row', alignItems: 'center',
  },
  trackBannerIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  trackBannerIconText: { color: COLORS.green, fontSize: 19, fontWeight: '700' },
  trackBannerCopy: { flex: 1, marginLeft: 11 },
  trackBannerTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '800' },
  trackBannerSubtitle: { color: COLORS.muted, fontSize: 10, marginTop: 4 },
  trackBannerArrow: { color: COLORS.green, fontSize: 24, paddingLeft: 5 },
  adminWelcome: { padding: 20, borderRadius: 24, backgroundColor: COLORS.greenDark },
  adminWelcomeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  adminWelcomeEyebrow: { color: '#B5D9C6', fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  adminWelcomeBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.14)' },
  adminWelcomeBadgeText: { color: COLORS.white, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  adminWelcomeTitle: { color: COLORS.white, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 18 },
  adminWelcomeCopy: { color: '#D1E4D9', fontSize: 12, lineHeight: 19, marginTop: 5 },
  adminWelcomeFooter: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 18 },
  adminWelcomeFooterText: { color: '#B5D9C6', fontSize: 9, fontWeight: '700' },
  adminWelcomeFooterDot: { color: '#86B69D', fontSize: 12 },
  adminSectionHeading: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
    marginTop: 27, marginBottom: 13,
  },
  adminSectionTitle: { color: COLORS.ink, fontSize: 19, fontWeight: '800', marginTop: 4 },
  adminSectionLink: { color: COLORS.green, fontSize: 10, fontWeight: '800', marginBottom: 3 },
  adminStatsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10,
  },
  adminStatCard: {
    width: '48.4%', minHeight: 112, padding: 14, borderRadius: 17,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line,
  },
  adminStatValue: { color: COLORS.greenDark, fontSize: 27, fontWeight: '800' },
  adminStatLabel: { color: COLORS.ink, fontSize: 9, fontWeight: '900', letterSpacing: 0.65, marginTop: 8 },
  adminStatStatus: { color: COLORS.muted, fontSize: 9, marginTop: 4 },
  adminRequestCard: {
    padding: 15, marginBottom: 9, borderRadius: 17,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line,
  },
  adminRequestTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  adminRequestTicket: { color: COLORS.green, fontSize: 10, fontWeight: '900' },
  adminRequestDate: { color: '#98A49D', fontSize: 9 },
  adminRequestService: { color: COLORS.ink, fontSize: 13, fontWeight: '800', marginTop: 10 },
  adminRequestCustomer: { color: COLORS.muted, fontSize: 10, marginTop: 4 },
  adminRequestIssue: { color: COLORS.ink, fontSize: 10, lineHeight: 15, marginTop: 8 },
  adminRequestStatus: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 11 },
  adminRequestStatusText: { color: COLORS.green, fontSize: 10, fontWeight: '700' },
  adminQuickActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 9, marginTop: 16 },
  adminQuickAction: {
    flex: 1, minHeight: 126, padding: 13, borderRadius: 16,
    backgroundColor: '#EAF2EC', borderWidth: 1, borderColor: '#DFE9E1',
  },
  adminQuickActionIcon: { color: COLORS.green, fontSize: 19 },
  adminQuickActionTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '800', marginTop: 10 },
  adminQuickActionCopy: { color: COLORS.muted, fontSize: 9, lineHeight: 14, marginTop: 4 },
  pageIntro: { marginTop: 16, marginBottom: 20 },
  pageTitle: { color: COLORS.ink, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.8, marginTop: 7 },
  pageSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 20, marginTop: 5 },
  emptyCard: {
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderRadius: 22,
    padding: 22, alignItems: 'center',
  },
  emptyIcon: { width: 55, height: 55, borderRadius: 19, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' },
  emptyIconText: { color: COLORS.green, fontSize: 28 },
  emptyTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '800', textAlign: 'center', marginTop: 15 },
  emptyCopy: { color: COLORS.muted, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 7, marginBottom: 20 },
  bookingCard: {
    padding: 17, marginBottom: 12, borderRadius: 20,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line,
  },
  bookingTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bookingTag: { backgroundColor: COLORS.mint, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  bookingTagText: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  bookingDate: { color: '#98A49D', fontSize: 10 },
  bookingService: { color: COLORS.ink, fontSize: 17, fontWeight: '800', marginTop: 13 },
  bookingDevice: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  issueDescriptionCard: { padding: 12, marginTop: 12, borderRadius: 12, backgroundColor: '#F6F8F5' },
  issueDescriptionLabel: { color: COLORS.green, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  issueDescription: { color: COLORS.ink, fontSize: 11, lineHeight: 17, marginTop: 5 },
  customerFeedbackCard: { padding: 12, marginTop: 10, borderRadius: 12, backgroundColor: COLORS.mint },
  customerFeedbackLabel: { color: COLORS.greenDark, fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  customerFeedbackText: { color: COLORS.ink, fontSize: 11, lineHeight: 17, marginTop: 5 },
  adminFeedbackForm: { marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: '#F6F8F5' },
  adminFeedbackLabel: { color: COLORS.ink, fontSize: 8, fontWeight: '900', letterSpacing: 0.8, marginBottom: 8 },
  adminFeedbackInput: {
    minHeight: 75, maxHeight: 150, padding: 10, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.white,
    color: COLORS.ink, fontSize: 11, lineHeight: 17,
  },
  feedbackFormFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  feedbackCharacterCount: { color: COLORS.muted, fontSize: 9 },
  feedbackSubmitButton: {
    minHeight: 36, paddingHorizontal: 13, borderRadius: 10,
    backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center',
  },
  feedbackSubmitButtonDisabled: { opacity: 0.6 },
  feedbackSubmitText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  statusLine: { flexDirection: 'row', alignItems: 'center', marginTop: 18, gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 5, backgroundColor: COLORS.green },
  statusLabel: { color: COLORS.green, fontSize: 12, fontWeight: '800' },
  statusNote: { color: COLORS.muted, fontSize: 11, marginTop: 6 },
  progressTrack: { height: 5, backgroundColor: '#E9EEEA', borderRadius: 4, marginTop: 16, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.green, borderRadius: 4 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 },
  historyList: { marginTop: 13, gap: 10 },
  historyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  historyDot: { width: 7, height: 7, marginTop: 4, borderRadius: 4, backgroundColor: '#88B69A' },
  historyCopy: { flex: 1 },
  historyTitle: { color: COLORS.ink, fontSize: 10, fontWeight: '700' },
  historyDate: { color: COLORS.muted, fontSize: 9, marginTop: 3 },
  progressLabel: { color: '#9AA69F', fontSize: 8, fontWeight: '800', letterSpacing: 0.6 },
  adminAction: { padding: 11, marginTop: 15, borderRadius: 11, backgroundColor: '#F2F6F3' },
  adminActionText: { color: COLORS.green, textAlign: 'center', fontSize: 11, fontWeight: '800' },
  hintCard: { flexDirection: 'row', alignItems: 'center', marginTop: 17, gap: 10, paddingHorizontal: 4 },
  hintIcon: {
    width: 19, height: 19, borderRadius: 10, overflow: 'hidden', color: COLORS.green,
    textAlign: 'center', lineHeight: 19, fontSize: 11, fontWeight: '800', backgroundColor: COLORS.mint,
  },
  hintText: { flex: 1, color: COLORS.muted, fontSize: 10, lineHeight: 16 },
  notificationCard: {
    flexDirection: 'row', alignItems: 'center', padding: 15, marginBottom: 10,
    borderRadius: 17, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line,
  },
  notificationIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' },
  notificationIconText: { color: COLORS.green, fontSize: 16, fontWeight: '800' },
  notificationCopy: { flex: 1, marginHorizontal: 11 },
  notificationTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '800' },
  notificationMessage: { color: COLORS.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.orange },
  customerCard: {
    padding: 16, marginBottom: 10, borderRadius: 17,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line,
  },
  customerName: { color: COLORS.ink, fontSize: 14, fontWeight: '800' },
  customerDetail: { color: COLORS.muted, fontSize: 11, marginTop: 6 },
  customerMeta: { color: '#98A49D', fontSize: 9, marginTop: 10 },
  profileCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderRadius: 20, paddingHorizontal: 16 },
  featureRow: { flexDirection: 'row', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#EEF1ED' },
  featureNumber: { width: 40, color: COLORS.green, fontSize: 11, fontWeight: '800', paddingTop: 2 },
  featureCopy: { flex: 1 },
  featureTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '800' },
  featureText: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 4 },
  adminCard: { marginTop: 14, padding: 17, borderRadius: 20, backgroundColor: '#EDF3EE', borderWidth: 1, borderColor: '#E1EAE2' },
  adminCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  adminCardTitle: { color: COLORS.ink, fontSize: 14, fontWeight: '800' },
  adminCardSubtitle: { color: COLORS.muted, fontSize: 10, marginTop: 5 },
  adminBadge: { backgroundColor: '#DDE6DF', paddingVertical: 5, paddingHorizontal: 8, borderRadius: 7 },
  adminBadgeActive: { backgroundColor: COLORS.green },
  adminBadgeText: { color: COLORS.muted, fontSize: 9, fontWeight: '900' },
  adminBadgeTextActive: { color: COLORS.white },
  adminFootnote: { color: COLORS.muted, fontSize: 10, lineHeight: 15, marginTop: 11 },
  signOutButton: {
    minHeight: 45, marginTop: 13, borderRadius: 13, borderWidth: 1,
    borderColor: COLORS.line, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center',
  },
  signOutButtonText: { color: COLORS.red, fontSize: 12, fontWeight: '800' },
  versionText: { color: '#9AA69F', textAlign: 'center', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 25 },
  tabBar: {
    minHeight: 67, paddingBottom: 4, paddingHorizontal: 11, backgroundColor: COLORS.white,
    borderTopWidth: 1, borderTopColor: COLORS.line, flexDirection: 'row', justifyContent: 'space-around',
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 7 },
  tabIconWrap: { minWidth: 45, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  tabIconWrapActive: { backgroundColor: COLORS.mint },
  tabIcon: { color: '#8B9991', fontSize: 19, lineHeight: 23 },
  tabIconActive: { color: COLORS.green, fontWeight: '800' },
  tabLabel: { color: '#8B9991', fontSize: 9, fontWeight: '600', marginTop: 2 },
  tabLabelActive: { color: COLORS.green, fontWeight: '800' },
  tabDot: { position: 'absolute', width: 6, height: 6, borderRadius: 3, right: 9, top: 3, backgroundColor: COLORS.orange },
  toast: {
    position: 'absolute', left: 22, right: 22, bottom: 82, minHeight: 46, borderRadius: 14,
    backgroundColor: COLORS.ink, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15,
    shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 5,
  },
  toastCheck: { color: '#9ED5B3', fontSize: 15, fontWeight: '900', marginRight: 10 },
  toastText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  modalSafe: { flex: 1, backgroundColor: COLORS.paper },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: COLORS.muted, fontSize: 12 },
  modalHeader: {
    height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: COLORS.line,
  },
  backButton: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  backButtonText: { color: COLORS.ink, fontSize: 29, lineHeight: 31, marginTop: -4 },
  modalTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  headerSpacer: { width: 36 },
  formContent: { padding: 21, paddingBottom: 35 },
  formIntro: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginBottom: 22 },
  fieldLabel: { color: COLORS.ink, fontSize: 9, fontWeight: '900', letterSpacing: 1.1, marginBottom: 9, marginTop: 16 },
  serviceChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: { paddingHorizontal: 11, paddingVertical: 9, borderRadius: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line },
  choiceChipSelected: { backgroundColor: COLORS.mint, borderColor: COLORS.green },
  choiceText: { color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  choiceTextSelected: { color: COLORS.green },
  input: {
    minHeight: 47, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1,
    borderColor: COLORS.line, backgroundColor: COLORS.white, color: COLORS.ink, fontSize: 12,
  },
  multilineInput: { minHeight: 88, paddingTop: 12 },
  formError: { color: COLORS.red, fontSize: 11, lineHeight: 17, marginTop: 13 },
  formFootnote: { color: COLORS.muted, fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 11 },

});
