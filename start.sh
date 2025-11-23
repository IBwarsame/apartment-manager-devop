#!/bin/bash
set -e

echo "🧹  Cleaning old containers and networks..."
docker-compose -f docker-compose.dev.yml down -v --remove-orphans

echo "🧱  Building project images..."
docker-compose -f docker-compose.dev.yml build

echo "🚀  Starting Apartment Manager stack..."
docker-compose -f docker-compose.dev.yml up
