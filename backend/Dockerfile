# Dipakai untuk deploy backend (misalnya di Render). Tidak perlu untuk menjalankan lokal.
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src ./src
RUN ./mvnw -q -B -DskipTests package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Batasi memori supaya muat di paket gratis (512 MB)
ENV JAVA_OPTS="-Xmx300m -XX:+UseSerialGC"
EXPOSE 8081
CMD ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
