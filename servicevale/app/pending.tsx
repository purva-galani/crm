import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, SafeAreaView, TouchableOpacity, Alert, Modal } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { databases } from '../lib/appwrite';
import { Query } from 'appwrite';
import { styles } from '../constants/PendingServicesScreen.styles';

const DATABASE_ID = '681c428b00159abb5e8b';
const COLLECTION_ID = '681d92600018a87c1478';
const USERS_COLLECTION_ID = '681c429800281e8a99bd'; 

type Service = {
  id: string;
  serviceType: string;
  clientName: string;
  address: string;
  phone: string;
  amount: string;
  status: string;
  date: string;
  serviceBoy: string;
  serviceDate: string;
  serviceTime: string;
};

type User = {
  id: string;
  name: string;
};

const PendingServicesScreen = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [allServices, setAllServices] = useState<Service[]>([]); 
  const [loading, setLoading] = useState(true);
  const [serviceBoys, setServiceBoys] = useState<User[]>([]);
  const [selectedServiceBoy, setSelectedServiceBoy] = useState<string | null>(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const fetchServiceBoys = async () => {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        USERS_COLLECTION_ID
      );
      
      const boys = response.documents.map(doc => ({
        id: doc.$id,
        name: doc.name
      }));
      
      setServiceBoys(boys);
    } catch (error) {
      console.error('Error fetching service boys:', error);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTION_ID,
        [
          Query.equal('status', 'pending'),
          Query.orderAsc('serviceDate'),  // First sort by date ascending
          Query.orderAsc('serviceTime')   // Then sort by time ascending
        ]
      );

      const formattedServices = response.documents.map(doc => ({
        id: doc.$id,
        serviceType: doc.serviceType,
        clientName: doc.clientName,
        address: doc.address,
        phone: doc.phoneNumber,
        amount: doc.billAmount,
        status: doc.status,
        date: new Date(doc.$createdAt).toLocaleString(),
        serviceBoy: doc.serviceboyName,
        serviceDate: doc.serviceDate,
        serviceTime: doc.serviceTime
      }));

      setAllServices(formattedServices);
      setServices(formattedServices); 
    } catch (error) {
      console.error('Error fetching services:', error);
      Alert.alert('Error', 'Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
    fetchServiceBoys();

    if (params.newService) {
      try {
        const newService = JSON.parse(params.newService as string);
        const formattedService = {
          id: newService.id,
          serviceType: newService.serviceType,
          clientName: newService.clientName,
          address: newService.address,
          phone: newService.phoneNumber,
          amount: `₹${newService.billAmount || '0'}`,
          status: 'pending',
          date: 'Just now',
          serviceBoy: newService.serviceboyName,
          serviceDate: newService.serviceDate || '',
          serviceTime: newService.serviceTime || ''
        };
        
        // Add to beginning of array (will be sorted properly on next fetch)
        setAllServices(prev => [formattedService, ...prev]);
        setServices(prev => {
          if (!selectedServiceBoy || selectedServiceBoy === newService.serviceboyName) {
            return [formattedService, ...prev];
          }
          return prev;
        });
        
        // Immediately refetch to get proper sorting
        fetchServices();
      } catch (error) {
        console.error('Error parsing new service:', error);
      }
    }
  }, [params.newService]);

  // Count pending orders by service boy
  const countPendingByServiceBoy = () => {
    const counts: Record<string, number> = { 'All': allServices.length };
    
    serviceBoys.forEach(boy => {
      counts[boy.name] = allServices.filter(service => service.serviceBoy === boy.name).length;
    });
    
    return counts;
  };

  const filterServices = (serviceBoyName: string | null) => {
    setSelectedServiceBoy(serviceBoyName);
    if (!serviceBoyName) {
      setServices(allServices);
    } else {
      const filtered = allServices.filter(service => 
        service.serviceBoy === serviceBoyName
      );
      setServices(filtered);
    }
    setFilterModalVisible(false);
  };

  const handleComplete = async (id: string) => {
    Alert.alert(
      'Complete Service',
      'Are you sure this service is completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              await databases.updateDocument(
                DATABASE_ID,
                COLLECTION_ID,
                id,
                { status: 'completed' }
              );
              
              setAllServices(prev => prev.filter(service => service.id !== id));
              setServices(prev => prev.filter(service => service.id !== id));
              
              const completedService = allServices.find(service => service.id === id);
              if (completedService) {
                router.push({
                  pathname: '/completed',
                  params: {
                    completedService: JSON.stringify(completedService)
                  }
                });
              }
            } catch (error) {
              console.error('Error completing service:', error);
              Alert.alert('Error', 'Failed to complete service');
            }
          }
        }
      ]
    );
  };

  const renderServiceItem = ({ item }: { item: Service }) => (
    <TouchableOpacity style={styles.serviceCard}>
      <View style={styles.serviceHeader}>
        <Text style={styles.serviceType}>{item.serviceType}</Text>
        <View style={[styles.statusBadge, styles.pendingBadge]}>
          <Text style={styles.statusText}>Pending</Text>
        </View>
      </View>

      <View style={styles.serviceDetails}>
        <View style={styles.detailRow}>
          <MaterialIcons name="person" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.clientName}</Text>
        </View>

        <View style={styles.detailRow}>
          <MaterialIcons name="location-on" size={16} color="#6B7280" />
          <Text style={styles.detailText} numberOfLines={1} ellipsizeMode="tail">
            {item.address}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <MaterialIcons name="phone" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.phone}</Text>
        </View>

        <View style={styles.detailRow}>
          <MaterialCommunityIcons name="currency-inr" size={16} color="#6B7280" />
          <Text style={styles.detailText}>
            {isNaN(Number(item.amount)) ? '0' : Number(item.amount).toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      <View style={styles.serviceFooter}>
        <Text 
          style={styles.serviceBoyText}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          Assigned to: {item.serviceBoy}
        </Text>
        <Text style={styles.dateText}>
          {item.serviceDate} • {item.serviceTime}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.completeButton}
        onPress={() => handleComplete(item.id)}
      >
        <Text style={styles.completeButtonText}>Mark as Completed</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Filter Button */}
      <TouchableOpacity 
        style={styles.filterButton}
        onPress={() => setFilterModalVisible(true)}
      >
        <Text style={styles.filterButtonText}>
          {selectedServiceBoy ? `Filter: ${selectedServiceBoy}` : 'Filter by Service Boy'}
        </Text>
        <MaterialIcons name="filter-list" size={20} color="#fff" />
      </TouchableOpacity>

      {/* Header with count */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pending Services</Text>
        <View style={styles.headerCountContainer}>
          <Text style={styles.headerCountText}>
            {selectedServiceBoy 
              ? `${services.length} of ${countPendingByServiceBoy()[selectedServiceBoy] || 0}`
              : services.length
            }
          </Text>
        </View>
      </View>

      {/* Filter Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={filterModalVisible}
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Service Boy</Text>
            
            <TouchableOpacity 
              style={styles.filterOption}
              onPress={() => filterServices(null)}
            >
              <View style={styles.filterOptionContainer}>
                <Text style={styles.filterOptionText}>All Service Boys</Text>
                <Text style={styles.countBadge}>{countPendingByServiceBoy()['All']}</Text>
              </View>
            </TouchableOpacity>
            
            {serviceBoys.map((boy) => (
              <TouchableOpacity 
                key={boy.id}
                style={styles.filterOption}
                onPress={() => filterServices(boy.name)}
              >
                <View style={styles.filterOptionContainer}>
                  <Text style={styles.filterOptionText}>{boy.name}</Text>
                  <Text style={styles.countBadge}>{countPendingByServiceBoy()[boy.name] || 0}</Text>
                </View>
              </TouchableOpacity>
            ))}
            
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {services.length > 0 ? (
      <FlatList
        data={services}
        renderItem={renderServiceItem}
        keyExtractor={(item) => item.id || Math.random().toString()} // Fallback if id is missing
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
      ) : (
        <View style={styles.emptyState}>
          <MaterialIcons name="pending-actions" size={48} color="#9CA3AF" />
          <Text style={styles.emptyText}>
            {selectedServiceBoy 
              ? `No pending services for ${selectedServiceBoy}`
              : 'No pending services'}
          </Text>
          <Text style={styles.emptySubtext}>All services are up to date</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

export default PendingServicesScreen;