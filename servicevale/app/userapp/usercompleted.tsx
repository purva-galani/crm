import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, SafeAreaView, TouchableOpacity, Modal, Alert, } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { databases } from '../../lib/appwrite';
import { Query } from 'appwrite';
import { styles } from '../../constants/userapp/CompletedServicesScreenuser.styles';

const DATABASE_ID = '681c428b00159abb5e8b';
const COLLECTION_ID = '681d92600018a87c1478';
const USERS_COLLECTION_ID = '681c429800281e8a99bd';

const CompletedServicesScreenUser = () => {
}

export default CompletedServicesScreenUser